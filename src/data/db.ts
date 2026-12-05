import Dexie, { type EntityTable } from 'dexie'
import { BACKUP_DB_NAME, DB_NAME } from './schema'
import type { Category, Entry, Month, Settings } from './types'
import type { Backup } from './backups'

/** Основная база: записи, категории, месяцы и настройки. */
export class BudgetDB extends Dexie {
  entries!: EntityTable<Entry, 'id'>
  categories!: EntityTable<Category, 'id'>
  months!: EntityTable<Month, 'id'>
  settings!: EntityTable<Settings, 'id'>

  constructor() {
    super(DB_NAME)

    // Версия 1 — приложение 0.1.
    // Старые версии здесь никогда не меняются. Новая версия схемы = новый блок ниже:
    //   this.version(2).stores({ ... }).upgrade(tx => migrateDatabase(tx, 1))
    // Перед открытием базы новой версии startup.ts сохраняет копию (backupBeforeUpgrade).
    this.version(1).stores({
      // В строке перечислены только поля, по которым нужен поиск. Остальные поля хранятся и так.
      entries: 'id, date, createdAt, type, categoryId',
      categories: 'id, order',
      months: 'id',
      settings: 'id',
    })
  }
}

/** База для копий данных. Хранит готовые файлы экспорта. */
export class BackupDB extends Dexie {
  backups!: EntityTable<Backup, 'id'>

  constructor() {
    super(BACKUP_DB_NAME)
    this.version(1).stores({
      backups: '++id, createdAt, reason',
    })
  }
}

export const db = new BudgetDB()
export const backupDb = new BackupDB()
