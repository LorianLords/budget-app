import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, formatDayMonth, formatEntryDate, monthIdOf, monthTitle, toISODate } from './dates'

describe('даты', () => {
  it('toISODate берёт местную дату', () => {
    expect(toISODate(new Date(2026, 11, 5, 23, 59))).toBe('2026-12-05')
    expect(toISODate(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
  })

  it('месяц и его название', () => {
    expect(monthIdOf('2026-12-05')).toBe('2026-12')
    expect(monthTitle('2026-12')).toBe('Декабрь 2026')
    expect(formatDayMonth('2026-12-05')).toBe('5 декабря')
  })

  it('addDays переходит через границу месяца и года', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('formatEntryDate: сегодня, вчера, дата', () => {
    expect(formatEntryDate('2026-12-05', '2026-12-05')).toBe('сегодня')
    expect(formatEntryDate('2026-12-04', '2026-12-05')).toBe('вчера')
    expect(formatEntryDate('2026-12-01', '2026-12-05')).toBe('1 дек')
  })

  it('daysBetween считает полные дни', () => {
    const day = 86_400_000
    expect(daysBetween(0, 7 * day)).toBe(7)
    expect(daysBetween(0, 7 * day - 1)).toBe(6)
  })
})
