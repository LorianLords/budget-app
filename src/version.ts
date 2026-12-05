import type { ISODate } from './data/types'

/** Версия приложения из package.json, например '0.1.0'. */
export const APP_VERSION: string = __APP_VERSION__

export interface Release {
  version: string
  date: ISODate
  items: string[]
}

/** «Что нового». Новая версия добавляется в начало списка. */
export const CHANGELOG: Release[] = [
  {
    version: '0.1.1',
    date: '2026-12-05',
    items: [
      'Если запуск завис, приложение перезапустится само. Свайп вниз больше не перезагружает экран.',
      'Окно записи: сначала сумма, потом название, дата и категория.',
      'В списке дата стоит под суммой: «01.12 дек».',
      'Тёмная тема стала на тон светлее.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-05',
    items: [
      'Главный экран: остаток сейчас, последние 6 записей и категории, свежие сверху.',
      'Быстрый ввод траты и дохода: сумма, категория, «Сохранить». Сохранение можно отменить.',
      'Правка и удаление записи: нажмите на неё.',
      'Экспорт и импорт файла, ежедневные копии внутри приложения.',
      'Работает без интернета. Интернет (VPN) нужен только для обновлений.',
    ],
  },
]

/** '0.1.0' → '0.1', '1.2.3' → '1.2.3'. */
export function shortVersion(version: string): string {
  return version.replace(/\.0$/, '')
}

/** Сравнивает версии вида '0.10.2': отрицательное — a старше, положительное — a новее. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

/** Версии, вышедшие после `lastSeen`, новые первыми. Если ничего не видели — только текущая. */
export function releasesSince(lastSeen: string | null): Release[] {
  if (!lastSeen) return CHANGELOG.slice(0, 1)
  return CHANGELOG.filter((release) => compareVersions(release.version, lastSeen) > 0)
}
