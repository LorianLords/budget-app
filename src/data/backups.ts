/**
 * Копии данных внутри приложения. Лежат в отдельной базе (budget-backups).
 *
 * Важно: копии хранятся в том же браузере. Очистка данных Chrome удалит и их,
 * поэтому от этого защищает только экспорт в файл.
 */
import Dexie from 'dexie'
import { toISODate } from '../lib/dates'
import { APP_VERSION } from '../version'
import { backupDb, db } from './db'
import { buildExportFile, type ExportFile } from './exportFile'
import type { AllData } from './types'

export type BackupReason =
  | 'daily'
  | 'before-migration'
  | 'before-import'
  | 'before-restore'
  | 'before-update'

export interface Backup {
  id?: number
  createdAt: number
  reason: BackupReason
  /** Полный файл экспорта. У копии перед миграцией данные в старом формате. */
  file: ExportFile
}

export const REASON_LABELS: Record<BackupReason, string> = {
  daily: 'Ежедневная',
  'before-migration': 'Перед переводом данных',
  'before-import': 'Перед импортом',
  'before-restore': 'Перед восстановлением',
  'before-update': 'Перед обновлением',
}

/** Сколько копий каждого вида хранить: ежедневных — 7, остальных — по 5. */
export function keepLimit(reason: BackupReason): number {
  return reason === 'daily' ? 7 : 5
}

/** Все данные пользователя одним снимком. */
export async function readAllData(): Promise<AllData> {
  return db.transaction('r', db.entries, db.categories, db.months, async () => ({
    entries: await db.entries.toArray(),
    categories: await db.categories.toArray(),
    months: await db.months.toArray(),
  }))
}

/** Есть ли что сохранять: хоть одна запись или начатый месяц. */
export function hasUserData(data: AllData): boolean {
  return data.entries.length > 0 || data.months.length > 0
}

/** Делает копию текущих данных. Пустые данные не копирует и возвращает null. */
export async function createBackup(reason: BackupReason, now = new Date()): Promise<Backup | null> {
  const data = await readAllData()
  if (!hasUserData(data)) return null
  return saveBackup({ createdAt: now.getTime(), reason, file: buildExportFile(data, now) })
}

async function saveBackup(backup: Backup): Promise<Backup> {
  const id = await backupDb.backups.add(backup)
  await pruneBackups()
  return { ...backup, id }
}

/** Удаляет лишние старые копии, оставляя по keepLimit() каждого вида. */
export async function pruneBackups(): Promise<void> {
  const all = await backupDb.backups.orderBy('createdAt').reverse().toArray()
  const counts = new Map<BackupReason, number>()
  const extra: number[] = []
  for (const backup of all) {
    const count = (counts.get(backup.reason) ?? 0) + 1
    counts.set(backup.reason, count)
    if (count > keepLimit(backup.reason) && backup.id !== undefined) extra.push(backup.id)
  }
  await backupDb.backups.bulkDelete(extra)
}

/** Раз в день, при первом открытии, делает ежедневную копию. */
export async function ensureDailyBackup(now = new Date()): Promise<Backup | null> {
  const last = await backupDb.backups.where('reason').equals('daily').sortBy('createdAt')
  const latest = last[last.length - 1]
  if (latest && toISODate(new Date(latest.createdAt)) === toISODate(now)) return null
  return createBackup('daily', now)
}

/** Копии, новые первыми. */
export async function listBackups(): Promise<Backup[]> {
  return backupDb.backups.orderBy('createdAt').reverse().toArray()
}

/**
 * Вызывается до открытия основной базы. Если в браузере лежит база старой версии схемы,
 * а приложение уже новее, сохраняет копию старых данных как есть. Только потом база обновляется.
 * Возвращает true, если копия сделана.
 */
export async function backupBeforeUpgrade(
  dbName: string,
  targetVersion: number,
  now = new Date(),
): Promise<boolean> {
  if (!(await Dexie.exists(dbName))) return false

  // Без описания схемы Dexie открывает базу «как есть» и видит все её таблицы
  const old = new Dexie(dbName)
  try {
    await old.open()
    if (old.verno >= targetVersion) return false

    const data: Record<string, unknown[]> = {}
    for (const table of old.tables) data[table.name] = await table.toArray()

    const file = buildExportFile(data as unknown as AllData, now)
    await saveBackup({
      createdAt: now.getTime(),
      reason: 'before-migration',
      file: { ...file, schemaVersion: old.verno, appVersion: `до ${APP_VERSION}` },
    })
    return true
  } finally {
    old.close()
  }
}
