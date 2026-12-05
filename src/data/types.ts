/**
 * Деньги храним целыми числами в тенге: 1 манат = 100 тенге.
 * Так 0,1 + 0,2 не превращается в 0,30000000000000004.
 */
export type Tenge = number

/** Дата без времени, по местному времени телефона: '2026-12-05'. */
export type ISODate = string

/** Месяц: '2026-12'. */
export type MonthId = string

export type EntryType = 'expense' | 'income'

/** Запись: трата или доход. */
export interface Entry {
  id: string
  type: EntryType
  /** Всегда больше нуля. Трата это или доход, задаёт `type`. */
  amount: Tenge
  /** Категория траты. У дохода всегда null. */
  categoryId: string | null
  /** Название траты или «откуда» у дохода. Может быть пустым. */
  name: string
  date: ISODate
  /** Время ввода (Date.now()). По нему строятся «Последние». */
  createdAt: number
}

export interface Category {
  id: string
  name: string
  /** Ключ цвета из палитры в styles.css: --t-<color>. */
  color: string
  hidden: boolean
  /** Порядок в списке «без трат» и среди категорий без трат в окне ввода. */
  order: number
}

export interface Month {
  id: MonthId
  /** Сколько денег было на начало месяца. */
  openingBalance: Tenge
  /** Когда месяц закрыли (с версии 0.4). Пока всегда null. */
  closedAt: number | null
}

/** Одна строка с настройками, id всегда 'main'. */
export interface Settings {
  id: 'main'
  /** Пройден ли первый запуск (ввод начального остатка или импорт). */
  setupDone: boolean
  setupAt: number | null
  lastExportAt: number | null
  /** Версия, «Что нового» которой уже показали. */
  lastSeenVersion: string | null
}

/** Все данные пользователя: то, что попадает в экспорт и в копии. */
export interface AllData {
  entries: Entry[]
  categories: Category[]
  months: Month[]
}
