/**
 * Проверка хранения на настоящей (в памяти) IndexedDB: запуск, записи, смена месяца,
 * копии, импорт, восстановление и копия перед обновлением схемы.
 */
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { expense, income } from '../test/factories'
import {
  addEntry,
  completeSetup,
  deleteEntry,
  ensureCurrentMonth,
  importData,
  putEntry,
  restoreBackup,
  updateEntry,
  validateEntry,
} from './actions'
import { backupBeforeUpgrade, createBackup, ensureDailyBackup, listBackups, readAllData } from './backups'
import { DEFAULT_CATEGORIES } from './categories'
import { backupDb, db } from './db'
import { buildExportFile } from './exportFile'
import { SCHEMA_VERSION } from './schema'
import { startApp } from './startup'

const DEC_5 = new Date(2026, 11, 5, 12, 0)
const TODAY = '2026-12-05'

beforeEach(async () => {
  await db.delete()
  await backupDb.delete()
})

async function startWithSetup(openingManat = 4000) {
  await startApp(DEC_5)
  await completeSetup(openingManat * 100, TODAY, DEC_5.getTime())
}

describe('первый запуск', () => {
  it('создаёт 14 категорий и настройки, но не месяц', async () => {
    await startApp(DEC_5)
    expect(await db.categories.count()).toBe(14)
    expect(await db.settings.get('main')).toMatchObject({ setupDone: false })
    expect(await db.months.count()).toBe(0)
  })

  it('после ввода остатка открывается текущий месяц', async () => {
    await startWithSetup(4000)
    expect(await db.months.get('2026-12')).toEqual({ id: '2026-12', openingBalance: 400000, closedAt: null })
    expect(await db.settings.get('main')).toMatchObject({ setupDone: true })
  })

  it('версия базы совпадает с версией схемы', async () => {
    await startApp(DEC_5)
    expect(db.verno).toBe(SCHEMA_VERSION)
  })

  it('сообщает шаги запуска по порядку', async () => {
    const steps: string[] = []
    await startApp(DEC_5, (step) => steps.push(step))
    expect(steps).toEqual(['backups', 'check', 'open', 'seed', 'month', 'daily'])
  })

  it('повторный запуск ничего не дублирует', async () => {
    await startWithSetup()
    db.close()
    await startApp(DEC_5)
    expect(await db.categories.count()).toBe(14)
    expect(await db.months.count()).toBe(1)
  })
})

describe('записи', () => {
  beforeEach(() => startWithSetup())

  const input = { type: 'expense' as const, amount: 12000, categoryId: 'grocery', name: ' Хлеб ', date: TODAY }

  it('добавляет, правит, удаляет и возвращает', async () => {
    const created = await addEntry(input, TODAY)
    expect(created).toMatchObject({ amount: 12000, name: 'Хлеб', categoryId: 'grocery' })

    const previous = await updateEntry(created.id, { ...input, amount: 15000 }, TODAY)
    expect(previous.amount).toBe(12000)
    expect((await db.entries.get(created.id))!.amount).toBe(15000)

    // «Отменить» правку
    await putEntry(previous)
    expect((await db.entries.get(created.id))!.amount).toBe(12000)

    const deleted = await deleteEntry(created.id)
    expect(await db.entries.count()).toBe(0)
    await putEntry(deleted!)
    expect(await db.entries.count()).toBe(1)
  })

  it('у дохода категория всегда пустая', async () => {
    const created = await addEntry({ ...input, type: 'income', name: 'Зарплата' }, TODAY)
    expect(created.categoryId).toBeNull()
  })

  it('проверка формы', () => {
    expect(validateEntry({ ...input, amount: null }, TODAY)).toMatch('Введите сумму')
    expect(validateEntry({ ...input, amount: 0 }, TODAY)).toMatch('больше нуля')
    expect(validateEntry({ ...input, categoryId: null }, TODAY)).toBe('Выберите категорию')
    expect(validateEntry({ ...input, type: 'income', categoryId: null }, TODAY)).toBeNull()
    expect(validateEntry({ ...input, date: '2026-11-30' }, TODAY)).toMatch('текущем месяце')
    expect(validateEntry({ ...input, date: '2026-12-06' }, TODAY)).toMatch('позже сегодняшней')
  })

  it('неверная запись не сохраняется', async () => {
    await expect(addEntry({ ...input, categoryId: null }, TODAY)).rejects.toThrow('Выберите категорию')
    expect(await db.entries.count()).toBe(0)
  })
})

describe('смена месяца', () => {
  it('новый месяц начинается с остатка прошлого', async () => {
    await startWithSetup(4000)
    await db.entries.bulkAdd([
      expense(1000, 'home', '2026-12-10'),
      income(500, '2026-12-15'),
      expense(250.5, 'food', '2026-12-31'),
    ])
    await ensureCurrentMonth('2027-01-01')
    expect(await db.months.get('2027-01')).toEqual({ id: '2027-01', openingBalance: 324950, closedAt: null })
    // Декабрь остался на месте
    expect(await db.months.get('2026-12')).toBeDefined()
    expect(await db.entries.count()).toBe(3)
  })

  it('до первого запуска месяц не создаётся', async () => {
    await startApp(DEC_5)
    await ensureCurrentMonth('2027-01-01')
    expect(await db.months.count()).toBe(0)
  })
})

describe('копии', () => {
  it('ежедневная копия — одна в день, хранятся последние 7', async () => {
    await startWithSetup()
    for (let day = 1; day <= 10; day++) {
      const at = new Date(2026, 11, day, 9, 0)
      await ensureDailyBackup(at)
      await ensureDailyBackup(new Date(2026, 11, day, 18, 0)) // второй раз в тот же день — без копии
    }
    const daily = (await listBackups()).filter((b) => b.reason === 'daily')
    expect(daily).toHaveLength(7)
    expect(new Date(daily[0]!.createdAt).getDate()).toBe(10)
  })

  it('пустые данные не копируются', async () => {
    await startApp(DEC_5)
    expect(await createBackup('daily', DEC_5)).toBeNull()
  })

  it('импорт заменяет данные, а перед этим делает копию', async () => {
    await startWithSetup(4000)
    await addEntry({ type: 'expense', amount: 999, categoryId: 'home', name: 'Старое', date: TODAY }, TODAY)

    const incoming = buildExportFile(
      {
        categories: DEFAULT_CATEGORIES,
        months: [{ id: '2026-12', openingBalance: 100000, closedAt: null }],
        entries: [expense(50, 'pet', '2026-12-02', { name: 'Корм' })],
      },
      DEC_5,
    )
    await importData(incoming, TODAY, DEC_5)

    const data = await readAllData()
    expect(data.entries.map((e) => e.name)).toEqual(['Корм'])
    expect(data.months[0]!.openingBalance).toBe(100000)

    const [backup] = await listBackups()
    expect(backup!.reason).toBe('before-import')
    expect(backup!.file.data.entries.map((e) => e.name)).toEqual(['Старое'])
  })

  it('восстановление из копии возвращает данные', async () => {
    await startWithSetup()
    await addEntry({ type: 'expense', amount: 500, categoryId: 'home', name: 'Было', date: TODAY }, TODAY)
    const saved = await createBackup('daily', DEC_5)
    await db.entries.clear()

    await restoreBackup(saved!.id!, TODAY, DEC_5)
    expect((await db.entries.toArray()).map((e) => e.name)).toEqual(['Было'])
    // Пустое состояние перед восстановлением тоже сохранено: месяц в нём был
    expect((await listBackups())[0]!.reason).toBe('before-restore')
  })
})

describe('копия перед обновлением схемы', () => {
  it('сохраняет старую базу как есть, до обновления', async () => {
    // Изображаем базу «старой версии», в которой уже есть данные
    const name = 'old-budget-test'
    const old = new Dexie(name)
    old.version(1).stores({ entries: 'id', months: 'id' })
    await old.table('entries').add({ id: 'x', amount: 100 })
    old.close()

    await backupDb.open()
    expect(await backupBeforeUpgrade(name, 2, DEC_5)).toBe(true)

    const [backup] = await listBackups()
    expect(backup!.reason).toBe('before-migration')
    expect(backup!.file.schemaVersion).toBe(1)
    expect(backup!.file.data.entries).toEqual([{ id: 'x', amount: 100 }])

    // Если версия уже актуальная — копия не нужна
    expect(await backupBeforeUpgrade(name, 1, DEC_5)).toBe(false)
    await Dexie.delete(name)
  })

  it('на новом телефоне базы ещё нет — копия не делается', async () => {
    await backupDb.open()
    expect(await backupBeforeUpgrade('nothing-here', 1, DEC_5)).toBe(false)
  })
})
