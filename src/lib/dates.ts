import type { ISODate, MonthId } from '../data/types'

const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

const pad = (n: number) => String(n).padStart(2, '0')

/** Дата по местному времени телефона: '2026-12-05'. */
export function toISODate(date: Date): ISODate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** '2026-12-05' → '2026-12'. */
export function monthIdOf(date: ISODate): MonthId {
  return date.slice(0, 7)
}

/** '2026-12' → '2026-12-01'. */
export function firstDayOf(monthId: MonthId): ISODate {
  return `${monthId}-01`
}

function parts(date: ISODate) {
  const [year, month, day] = date.split('-').map(Number)
  return { year: year!, month: month!, day: day! }
}

/** '2026-12' → «Декабрь 2026». */
export function monthTitle(monthId: MonthId): string {
  const { year, month } = parts(`${monthId}-01`)
  return `${MONTHS[month - 1]} ${year}`
}

/** '2026-12-05' → «5 декабря». */
export function formatDayMonth(date: ISODate): string {
  const { month, day } = parts(date)
  return `${day} ${MONTHS_GENITIVE[month - 1]}`
}

/** Сдвиг даты на n дней: addDays('2026-12-01', -1) → '2026-11-30'. */
export function addDays(date: ISODate, days: number): ISODate {
  const { year, month, day } = parts(date)
  return toISODate(new Date(year, month - 1, day + days))
}

/** Дата записи в списке: «сегодня», «вчера» или «5 дек». */
export function formatEntryDate(date: ISODate, today: ISODate): string {
  if (date === today) return 'сегодня'
  if (date === addDays(today, -1)) return 'вчера'
  const { month, day } = parts(date)
  return `${day} ${MONTHS_SHORT[month - 1]}`
}

/** Время копии или экспорта: «5 декабря, 14:30». */
export function formatDateTime(ms: number): string {
  const d = new Date(ms)
  return `${formatDayMonth(toISODate(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Сколько полных дней прошло между двумя моментами. */
export function daysBetween(fromMs: number, toMs: number): number {
  return Math.floor((toMs - fromMs) / 86_400_000)
}
