/**
 * Все действия, которые меняют данные. Экраны вызывают только эти функции.
 */
import { monthTotals } from '../lib/calc'
import { monthIdOf } from '../lib/dates'
import { APP_VERSION } from '../version'
import { createBackup } from './backups'
import { backupDb, db } from './db'
import { checkExportFile, type ExportFile } from './exportFile'
import type { AllData, Entry, EntryType, ISODate, MonthId, Settings, Tenge } from './types'

// ---------- Записи ----------

/** То, что приходит из окна ввода. amount = null, если сумму не удалось разобрать. */
export interface EntryInput {
  type: EntryType
  amount: Tenge | null
  categoryId: string | null
  name: string
  date: ISODate
}

/** Проверка перед сохранением. Возвращает текст ошибки для пользователя или null. */
export function validateEntry(input: EntryInput, today: ISODate): string | null {
  if (input.amount === null) return 'Введите сумму, например 12,50'
  if (input.amount <= 0) return 'Сумма должна быть больше нуля'
  if (input.type === 'expense' && !input.categoryId) return 'Выберите категорию'
  if (monthIdOf(input.date) !== monthIdOf(today)) return 'Дата должна быть в текущем месяце'
  if (input.date > today) return 'Дата не может быть позже сегодняшней'
  return null
}

function toEntryFields(input: EntryInput, today: ISODate): Omit<Entry, 'id' | 'createdAt'> {
  const problem = validateEntry(input, today)
  if (problem) throw new Error(problem)
  return {
    type: input.type,
    amount: input.amount!,
    categoryId: input.type === 'expense' ? input.categoryId : null,
    name: input.name.trim(),
    date: input.date,
  }
}

export async function addEntry(input: EntryInput, today: ISODate, now = Date.now()): Promise<Entry> {
  const entry: Entry = { id: crypto.randomUUID(), ...toEntryFields(input, today), createdAt: now }
  await db.entries.add(entry)
  return entry
}

/** Меняет запись и возвращает её прежний вид (для «Отменить»). */
export async function updateEntry(id: string, input: EntryInput, today: ISODate): Promise<Entry> {
  const previous = await db.entries.get(id)
  if (!previous) throw new Error('Запись не найдена')
  await db.entries.put({ ...previous, ...toEntryFields(input, today) })
  return previous
}

/** Удаляет запись и возвращает её (для «Отменить»). */
export async function deleteEntry(id: string): Promise<Entry | undefined> {
  const entry = await db.entries.get(id)
  await db.entries.delete(id)
  return entry
}

/** Кладёт запись обратно как была. Нужна для «Отменить». */
export async function putEntry(entry: Entry): Promise<void> {
  await db.entries.put(entry)
}

// ---------- Месяцы ----------

export async function entriesOfMonth(monthId: MonthId): Promise<Entry[]> {
  return db.entries.where('date').startsWith(`${monthId}-`).toArray()
}

/** Меняет начальный остаток и возвращает прежний. */
export async function setOpeningBalance(monthId: MonthId, amount: Tenge): Promise<Tenge> {
  const month = await db.months.get(monthId)
  if (!month) throw new Error('Месяц не найден')
  await db.months.update(monthId, { openingBalance: amount })
  return month.openingBalance
}

/**
 * Если наступил новый месяц, открывает его. Начальный остаток = остаток прошлого месяца.
 * Записи прошлого месяца остаются в базе; архив и очистка появятся в версии 0.4.
 */
export async function ensureCurrentMonth(today: ISODate): Promise<void> {
  const monthId = monthIdOf(today)
  await db.transaction('rw', db.months, db.entries, db.settings, async () => {
    const settings = await db.settings.get('main')
    if (!settings?.setupDone) return
    if (await db.months.get(monthId)) return

    const previous = await db.months.where('id').below(monthId).last()
    const opening = previous
      ? monthTotals(await entriesOfMonth(previous.id), previous.openingBalance).balance
      : 0
    await db.months.add({ id: monthId, openingBalance: opening, closedAt: null })
  })
}

// ---------- Первый запуск и настройки ----------

/** Первый запуск: пользователь ввёл, сколько у него денег сейчас. */
export async function completeSetup(openingBalance: Tenge, today: ISODate, now = Date.now()) {
  await db.transaction('rw', db.months, db.settings, async () => {
    await db.months.put({ id: monthIdOf(today), openingBalance, closedAt: null })
    await db.settings.update('main', { setupDone: true, setupAt: now, lastSeenVersion: APP_VERSION })
  })
}

export async function getSettings(): Promise<Settings | undefined> {
  return db.settings.get('main')
}

export async function markExported(now = Date.now()) {
  await db.settings.update('main', { lastExportAt: now })
}

export async function markVersionSeen(version = APP_VERSION) {
  await db.settings.update('main', { lastSeenVersion: version })
}

// ---------- Импорт и восстановление ----------

/** Заменяет все данные одним действием: либо всё запишется, либо ничего. */
export async function replaceAllData(data: AllData): Promise<void> {
  await db.transaction('rw', db.entries, db.categories, db.months, async () => {
    await Promise.all([db.entries.clear(), db.categories.clear(), db.months.clear()])
    await db.categories.bulkPut(data.categories)
    await db.entries.bulkPut(data.entries)
    await db.months.bulkPut(data.months)
  })
}

/** Импорт файла: копия текущих данных → замена → открытие текущего месяца. */
export async function importData(file: ExportFile, today: ISODate, now = new Date()): Promise<void> {
  await createBackup('before-import', now)
  await replaceAllData(file.data)
  const settings = await db.settings.get('main')
  await db.settings.update('main', {
    setupDone: true,
    setupAt: settings?.setupAt ?? now.getTime(),
    lastSeenVersion: settings?.lastSeenVersion ?? APP_VERSION,
  })
  await ensureCurrentMonth(today)
}

/** Восстановление из копии внутри приложения. Перед этим сохраняется копия текущих данных. */
export async function restoreBackup(id: number, today: ISODate, now = new Date()): Promise<void> {
  const backup = await backupDb.backups.get(id)
  if (!backup) throw new Error('Копия не найдена')
  const checked = checkExportFile(backup.file)
  if (!checked.ok) throw new Error(checked.error)
  await createBackup('before-restore', now)
  await replaceAllData(checked.file.data)
  await ensureCurrentMonth(today)
}
