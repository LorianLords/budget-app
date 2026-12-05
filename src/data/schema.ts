/** Имя базы в IndexedDB браузера. Менять нельзя: иначе приложение «потеряет» данные. */
export const DB_NAME = 'budget'

/** Отдельная база для копий: если основная сломается, копии останутся. */
export const BACKUP_DB_NAME = 'budget-backups'

/**
 * Текущая версия схемы данных. Растёт, когда меняется формат хранения.
 * Вместе с ней в db.ts добавляется новый `this.version(N)`, а в migrations.ts — шаг перевода.
 */
export const SCHEMA_VERSION = 1
