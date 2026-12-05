import { describe, expect, it } from 'vitest'
import { expense, income } from '../test/factories'
import { DEFAULT_CATEGORIES } from './categories'
import { buildExportFile, exportFileName, parseExportText, summarizeData } from './exportFile'
import { SCHEMA_VERSION } from './schema'
import type { AllData } from './types'

const sample: AllData = {
  categories: DEFAULT_CATEGORIES,
  months: [{ id: '2026-12', openingBalance: 400000, closedAt: null }],
  entries: [
    expense(305.13, 'grocery', '2026-12-17', { name: 'COPAN — продукты домой' }),
    expense(40.5, 'groceryopt', '2026-12-17'),
    income(500, '2026-12-03', { name: 'Зарплата' }),
  ],
}
const now = new Date(2026, 11, 20, 10, 30)

/** Портит одно поле в файле и возвращает текст. */
function brokenFile(change: (file: Record<string, any>) => void): string {
  const file = JSON.parse(JSON.stringify(buildExportFile(sample, now)))
  change(file)
  return JSON.stringify(file)
}

describe('экспорт и импорт файла', () => {
  it('файл → текст → файл даёт те же данные', () => {
    const text = JSON.stringify(buildExportFile(sample, now))
    const result = parseExportText(text)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.file.data).toEqual(sample)
      expect(result.file.schemaVersion).toBe(SCHEMA_VERSION)
    }
  })

  it('имя файла с датой', () => {
    expect(exportFileName(now)).toBe('budget-2026-12-20.json')
  })

  it('не JSON', () => {
    expect(parseExportText('привет')).toEqual({ ok: false, error: expect.stringContaining('не JSON') })
  })

  it('чужой файл', () => {
    const result = parseExportText(JSON.stringify({ hello: 1 }))
    expect(result).toEqual({ ok: false, error: expect.stringContaining('не от приложения') })
  })

  it('файл от более новой версии приложения не загружается', () => {
    const result = parseExportText(brokenFile((f) => (f.schemaVersion = SCHEMA_VERSION + 1)))
    expect(result).toEqual({ ok: false, error: expect.stringContaining('обновите приложение') })
  })

  it('ловит неверную сумму, дату и категорию', () => {
    const badAmount = parseExportText(brokenFile((f) => (f.data.entries[0].amount = 12.5)))
    expect(badAmount).toEqual({ ok: false, error: 'Запись №1: неверная сумма.' })

    const badDate = parseExportText(brokenFile((f) => (f.data.entries[1].date = '17.12.2026')))
    expect(badDate).toEqual({ ok: false, error: 'Запись №2: неверная дата.' })

    const badCategory = parseExportText(brokenFile((f) => (f.data.entries[0].categoryId = 'nope')))
    expect(badCategory).toEqual({ ok: false, error: 'Запись №1: неизвестная категория.' })
  })

  it('без раздела данных', () => {
    const result = parseExportText(brokenFile((f) => delete f.data.months))
    expect(result).toEqual({ ok: false, error: 'В файле не хватает разделов с данными.' })
  })
})

describe('сводка для импорта', () => {
  it('считает записи, суммы и период', () => {
    expect(summarizeData(sample)).toEqual({
      entryCount: 3,
      expenseCount: 2,
      incomeCount: 1,
      spent: 34563,
      income: 50000,
      firstDate: '2026-12-03',
      lastDate: '2026-12-17',
      monthIds: ['2026-12'],
      categoryCount: 14,
    })
  })
})
