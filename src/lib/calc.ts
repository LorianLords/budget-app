/**
 * Все расчёты главного экрана. Только чистые функции: на вход массивы, на выход результат.
 * Их проверяют тесты в calc.test.ts.
 */
import type { Category, Entry, EntryType, ISODate, Tenge } from '../data/types'

/** Сколько записей показывать в блоке «Последние». */
export const LATEST_COUNT = 6

export interface MonthTotals {
  opening: Tenge
  income: Tenge
  spent: Tenge
  /** Остаток сейчас = начальный остаток + доходы − траты. */
  balance: Tenge
}

export function monthTotals(entries: Entry[], openingBalance: Tenge): MonthTotals {
  let income = 0
  let spent = 0
  for (const entry of entries) {
    if (entry.type === 'income') income += entry.amount
    else spent += entry.amount
  }
  return { opening: openingBalance, income, spent, balance: openingBalance + income - spent }
}

/** Порядок «свежее — выше»: по дате, а внутри одного дня по времени ввода. */
function newerFirst(a: Entry, b: Entry): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  return b.createdAt - a.createdAt
}

export interface CategoryStat {
  category: Category
  total: Tenge
  count: number
  lastDate: ISODate
}

/**
 * Категории для главного экрана.
 * active — категории с тратами за месяц, свежие сверху (по последней трате).
 * unused — категории без трат, в обычном порядке; показываются внизу бледным списком.
 */
export function categoryStats(
  categories: Category[],
  entries: Entry[],
): { active: CategoryStat[]; unused: Category[] } {
  const visible = categories.filter((c) => !c.hidden).sort((a, b) => a.order - b.order)
  const expenses = entries.filter((e) => e.type === 'expense').sort(newerFirst)

  const stats = new Map<string, CategoryStat>()
  for (const entry of expenses) {
    const category = visible.find((c) => c.id === entry.categoryId)
    if (!category) continue
    const stat = stats.get(category.id)
    if (stat) {
      stat.total += entry.amount
      stat.count += 1
    } else {
      // Траты уже отсортированы, поэтому первая встреченная — самая свежая
      stats.set(category.id, { category, total: entry.amount, count: 1, lastDate: entry.date })
    }
  }

  // Map сохраняет порядок добавления — это и есть порядок свежести
  const active = [...stats.values()]
  const unused = visible.filter((c) => !stats.has(c.id))
  return { active, unused }
}

/** Порядок кнопок категорий в окне ввода: тот же, что на главной. */
export function categoriesForPicker(categories: Category[], entries: Entry[]): Category[] {
  const { active, unused } = categoryStats(categories, entries)
  return [...active.map((s) => s.category), ...unused]
}

/** «Последние»: записи в порядке ввода, только что введённая — первой. */
export function latestEntries(entries: Entry[], count = LATEST_COUNT): Entry[] {
  return [...entries].sort((a, b) => b.createdAt - a.createdAt).slice(0, count)
}

/** Траты одной категории, свежие сверху. */
export function entriesOfCategory(entries: Entry[], categoryId: string): Entry[] {
  return entries.filter((e) => e.type === 'expense' && e.categoryId === categoryId).sort(newerFirst)
}

/**
 * Подсказки к полю «Название»: прошлые названия того же типа, где встречается введённый текст.
 * Свежие первыми, без повторов, без точного совпадения с уже введённым.
 */
export function nameSuggestions(entries: Entry[], type: EntryType, query: string, limit = 4): string[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const entry of [...entries].sort((a, b) => b.createdAt - a.createdAt)) {
    const name = entry.name.trim()
    const key = name.toLowerCase()
    if (entry.type !== type || !name || seen.has(key)) continue
    seen.add(key)
    if (key !== q && key.includes(q)) result.push(name)
    if (result.length >= limit) break
  }
  return result
}

/** Категория, в которую последний раз записали трату с таким названием. */
export function lastCategoryForName(entries: Entry[], name: string): string | null {
  const key = name.trim().toLowerCase()
  const match = [...entries]
    .sort((a, b) => b.createdAt - a.createdAt)
    .find((e) => e.type === 'expense' && e.name.trim().toLowerCase() === key)
  return match?.categoryId ?? null
}
