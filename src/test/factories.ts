import type { Entry } from '../data/types'

let counter = 0

/** Трата для тестов. Сумма в манатах, чтобы тесты читались проще. */
export function expense(manat: number, categoryId: string, date: string, extra: Partial<Entry> = {}): Entry {
  counter += 1
  return {
    id: `e${counter}`,
    type: 'expense',
    amount: Math.round(manat * 100),
    categoryId,
    name: '',
    date,
    createdAt: counter,
    ...extra,
  }
}

/** Доход для тестов. */
export function income(manat: number, date: string, extra: Partial<Entry> = {}): Entry {
  counter += 1
  return {
    id: `i${counter}`,
    type: 'income',
    amount: Math.round(manat * 100),
    categoryId: null,
    name: '',
    date,
    createdAt: counter,
    ...extra,
  }
}
