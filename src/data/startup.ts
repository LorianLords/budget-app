/**
 * Запуск приложения. Порядок важен:
 * 1. Если база старой версии — сохранить копию, пока она ещё не обновлена.
 * 2. Открыть базу (Dexie сам выполнит обновление схемы).
 * 3. При первом запуске добавить категории и настройки.
 * 4. Открыть новый месяц, если он наступил.
 * 5. Сделать ежедневную копию.
 * 6. Попросить Chrome не удалять данные самому.
 */
import { toISODate } from '../lib/dates'
import { ensureCurrentMonth } from './actions'
import { backupBeforeUpgrade, ensureDailyBackup } from './backups'
import { DEFAULT_CATEGORIES } from './categories'
import { backupDb, db } from './db'
import { DB_NAME, SCHEMA_VERSION } from './schema'

export async function startApp(now = new Date()): Promise<void> {
  await backupDb.open()
  await backupBeforeUpgrade(DB_NAME, SCHEMA_VERSION, now)
  await db.open()
  await seedDefaults()
  await ensureCurrentMonth(toISODate(now))
  await ensureDailyBackup(now)
  void requestPersistentStorage()
}

async function seedDefaults(): Promise<void> {
  await db.transaction('rw', db.categories, db.settings, async () => {
    if ((await db.categories.count()) === 0) {
      await db.categories.bulkAdd(DEFAULT_CATEGORIES)
    }
    if (!(await db.settings.get('main'))) {
      await db.settings.add({
        id: 'main',
        setupDone: false,
        setupAt: null,
        lastExportAt: null,
        lastSeenVersion: null,
      })
    }
  })
}

/**
 * Просит браузер сделать хранилище постоянным, чтобы Chrome не стёр данные при нехватке места.
 * Возвращает true/false, или null, если браузер этого не умеет.
 */
export async function requestPersistentStorage(): Promise<boolean | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return null
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}

/** Понятный текст ошибки запуска. */
export function describeStartupError(error: unknown): string {
  const name = (error as { name?: string } | null)?.name
  if (name === 'VersionError') {
    return 'Данные сохранены более новой версией приложения. Обновите приложение: откройте его с интернетом (через VPN).'
  }
  if (name === 'MissingAPIError') {
    return 'Браузер не даёт сохранять данные. Откройте приложение в Chrome не в режиме инкогнито.'
  }
  const message = error instanceof Error ? error.message : String(error)
  return `Не удалось открыть данные: ${message}`
}
