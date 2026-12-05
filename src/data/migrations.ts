import { SCHEMA_VERSION } from './schema'
import type { AllData } from './types'

/**
 * Шаги перевода данных из одной версии схемы в следующую.
 * Ключ — версия, ИЗ которой переводим. Каждый шаг — чистая функция без побочных эффектов,
 * поэтому её легко проверить тестом.
 *
 * Эти же шаги используются в трёх местах:
 * - импорт файла, сохранённого старой версией приложения;
 * - восстановление старой копии;
 * - обновление базы в db.ts (`.upgrade()`).
 *
 * Пример будущего шага для 0.2:
 *   1: (data) => ({ ...data, planCards: [] }),
 */
type MigrationStep = (data: Record<string, unknown>) => Record<string, unknown>

export const MIGRATIONS: Record<number, MigrationStep> = {}

/** Переводит данные версии `fromVersion` в текущую версию схемы. */
export function migrateData(data: unknown, fromVersion: number): AllData {
  if (typeof data !== 'object' || data === null) {
    throw new Error('в файле нет данных')
  }
  let current = data as Record<string, unknown>
  for (let version = fromVersion; version < SCHEMA_VERSION; version++) {
    const step = MIGRATIONS[version]
    if (!step) throw new Error(`нет перехода с версии ${version} на ${version + 1}`)
    current = step(current)
  }
  return current as unknown as AllData
}
