/**
 * Файл экспорта: сборка, проверка при импорте и краткая сводка «что в файле».
 * Тот же формат хранится в копиях внутри приложения.
 */
import { toISODate } from '../lib/dates'
import { APP_VERSION } from '../version'
import { migrateData } from './migrations'
import { SCHEMA_VERSION } from './schema'
import type { AllData, ISODate, MonthId, Tenge } from './types'

export const APP_TAG = 'budget-app'

export interface ExportFile {
  app: typeof APP_TAG
  /** Версия схемы данных. По ней импорт понимает, нужно ли переводить данные. */
  schemaVersion: number
  appVersion: string
  /** Время экспорта, ISO-строка. */
  exportedAt: string
  /** Подсказка для человека и для Claude: все суммы в тенге. */
  amountUnit: 'tenge (1/100 manat)'
  data: AllData
}

export function buildExportFile(data: AllData, now: Date): ExportFile {
  return {
    app: APP_TAG,
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: now.toISOString(),
    amountUnit: 'tenge (1/100 manat)',
    data,
  }
}

export function exportFileName(now: Date): string {
  return `budget-${toISODate(now)}.json`
}

export type CheckResult = { ok: true; file: ExportFile } | { ok: false; error: string }

/** Разбирает текст файла. Не бросает исключений: ошибка приходит текстом для пользователя. */
export function parseExportText(text: string): CheckResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'Это не файл экспорта: внутри не JSON.' }
  }
  return checkExportFile(raw)
}

/** Проверяет файл (или копию) и переводит его данные в текущую версию схемы. */
export function checkExportFile(raw: unknown): CheckResult {
  if (!isObject(raw) || raw.app !== APP_TAG) {
    return { ok: false, error: 'Это файл не от приложения «Бюджет».' }
  }
  const version = raw.schemaVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: 'В файле не указана версия данных.' }
  }
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      error: 'Файл сохранён более новой версией приложения. Сначала обновите приложение.',
    }
  }

  let data: AllData
  try {
    data = migrateData(raw.data, version)
  } catch (error) {
    return { ok: false, error: `Не удалось перевести данные в новый формат: ${errorText(error)}.` }
  }

  const problem = findProblem(data)
  if (problem) return { ok: false, error: problem }

  return { ok: true, file: { ...(raw as unknown as ExportFile), schemaVersion: SCHEMA_VERSION, data } }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MONTH_RE = /^\d{4}-\d{2}$/

/** Ищет первую ошибку в данных. null — всё в порядке. */
function findProblem(data: AllData): string | null {
  if (!Array.isArray(data.entries) || !Array.isArray(data.categories) || !Array.isArray(data.months)) {
    return 'В файле не хватает разделов с данными.'
  }

  const categoryIds = new Set<string>()
  for (const [i, c] of data.categories.entries()) {
    const ok =
      isObject(c) &&
      isText(c.id) &&
      typeof c.name === 'string' &&
      typeof c.color === 'string' &&
      typeof c.hidden === 'boolean' &&
      typeof c.order === 'number'
    if (!ok) return `Категория №${i + 1} записана с ошибкой.`
    categoryIds.add(c.id)
  }

  for (const [i, e] of data.entries.entries()) {
    const where = `Запись №${i + 1}`
    if (!isObject(e) || !isText(e.id)) return `${where}: нет id.`
    if (e.type !== 'expense' && e.type !== 'income') return `${where}: неизвестный тип.`
    if (!Number.isInteger(e.amount) || e.amount <= 0) return `${where}: неверная сумма.`
    if (typeof e.date !== 'string' || !DATE_RE.test(e.date)) return `${where}: неверная дата.`
    if (typeof e.name !== 'string') return `${where}: нет названия.`
    if (typeof e.createdAt !== 'number') return `${where}: нет времени ввода.`
    if (e.type === 'expense' && !(typeof e.categoryId === 'string' && categoryIds.has(e.categoryId))) {
      return `${where}: неизвестная категория.`
    }
    if (e.type === 'income' && e.categoryId !== null) return `${where}: у дохода не бывает категории.`
  }

  for (const [i, m] of data.months.entries()) {
    const ok =
      isObject(m) &&
      typeof m.id === 'string' &&
      MONTH_RE.test(m.id) &&
      Number.isInteger(m.openingBalance) &&
      (m.closedAt === null || typeof m.closedAt === 'number')
    if (!ok) return `Месяц №${i + 1} записан с ошибкой.`
  }

  return null
}

export interface DataSummary {
  entryCount: number
  expenseCount: number
  incomeCount: number
  spent: Tenge
  income: Tenge
  firstDate: ISODate | null
  lastDate: ISODate | null
  monthIds: MonthId[]
  categoryCount: number
}

/** Сводка для экрана импорта: сколько записей, на какие суммы, за какой период. */
export function summarizeData(data: AllData): DataSummary {
  const dates = data.entries.map((e) => e.date).sort()
  const expenses = data.entries.filter((e) => e.type === 'expense')
  const incomes = data.entries.filter((e) => e.type === 'income')
  return {
    entryCount: data.entries.length,
    expenseCount: expenses.length,
    incomeCount: incomes.length,
    spent: expenses.reduce((sum, e) => sum + e.amount, 0),
    income: incomes.reduce((sum, e) => sum + e.amount, 0),
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
    monthIds: data.months.map((m) => m.id).sort(),
    categoryCount: data.categories.length,
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
