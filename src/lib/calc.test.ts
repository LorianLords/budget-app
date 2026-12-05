import { describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES } from '../data/categories'
import { expense, income } from '../test/factories'
import {
  categoriesForPicker,
  categoryStats,
  entriesOfCategory,
  lastCategoryForName,
  latestEntries,
  monthTotals,
  nameSuggestions,
} from './calc'

const names = (list: { name: string }[]) => list.map((c) => c.name)

describe('monthTotals', () => {
  it('остаток = начальный + доходы − траты', () => {
    const entries = [
      expense(120, 'grocery', '2026-12-01'),
      expense(30.5, 'food', '2026-12-02'),
      income(500, '2026-12-03'),
    ]
    expect(monthTotals(entries, 400000)).toEqual({
      opening: 400000,
      income: 50000,
      spent: 15050,
      balance: 434950,
    })
  })

  it('пустой месяц — остаток равен начальному', () => {
    expect(monthTotals([], 100000).balance).toBe(100000)
  })

  it('уходит в минус, если трат больше', () => {
    expect(monthTotals([expense(150, 'home', '2026-12-01')], 10000).balance).toBe(-5000)
  })
})

describe('categoryStats: свежие сверху', () => {
  it('пример из спецификации: мороженое, потом продукты домой', () => {
    const entries = [
      expense(15, 'food', '2026-12-05', { name: 'Мороженое' }),
      expense(305.13, 'grocery', '2026-12-05', { name: 'Продукты домой' }),
    ]
    const { active } = categoryStats(DEFAULT_CATEGORIES, entries)
    expect(active.map((s) => s.category.name)).toEqual(['Продуктовые', 'Личное питание'])
  })

  it('свежесть — по дате траты, а не по времени ввода', () => {
    const entries = [
      expense(10, 'transport', '2026-12-05'),
      // Введена позже, но датой раньше
      expense(20, 'health', '2026-12-03'),
    ]
    const { active } = categoryStats(DEFAULT_CATEGORIES, entries)
    expect(active.map((s) => s.category.id)).toEqual(['transport', 'health'])
  })

  it('считает сумму и число трат', () => {
    const entries = [
      expense(100, 'grocery', '2026-12-01'),
      expense(50.25, 'grocery', '2026-12-02'),
      income(1000, '2026-12-02'),
    ]
    const { active } = categoryStats(DEFAULT_CATEGORIES, entries)
    expect(active).toHaveLength(1)
    expect(active[0]).toMatchObject({ total: 15025, count: 2, lastDate: '2026-12-02' })
  })

  it('категории без трат — в обычном порядке, скрытые не показываются', () => {
    const categories = DEFAULT_CATEGORIES.map((c) => (c.id === 'reserve' ? { ...c, hidden: true } : c))
    const { unused } = categoryStats(categories, [expense(10, 'grocery', '2026-12-01')])
    expect(unused[0]!.id).toBe('groceryopt')
    expect(unused.map((c) => c.id)).not.toContain('grocery')
    expect(unused.map((c) => c.id)).not.toContain('reserve')
    expect(unused).toHaveLength(12)
  })

  it('окно ввода: тот же порядок, что на главной, все категории', () => {
    const picker = categoriesForPicker(DEFAULT_CATEGORIES, [
      expense(10, 'pet', '2026-12-01'),
      expense(10, 'gift', '2026-12-02'),
    ])
    expect(names(picker.slice(0, 3))).toEqual(['Подарки', 'Питомец', 'Продуктовые'])
    expect(picker).toHaveLength(14)
  })
})

describe('latestEntries', () => {
  it('6 последних по времени ввода, траты и доходы вместе', () => {
    const entries = Array.from({ length: 9 }, (_, i) =>
      i % 3 === 0 ? income(1, '2026-12-01', { name: `#${i}` }) : expense(1, 'home', '2026-12-01', { name: `#${i}` }),
    )
    const latest = latestEntries(entries)
    expect(latest).toHaveLength(6)
    expect(latest.map((e) => e.name)).toEqual(['#8', '#7', '#6', '#5', '#4', '#3'])
  })

  it('только что введённая запись со вчерашней датой — всё равно первая', () => {
    const today = expense(1, 'home', '2026-12-05')
    const yesterday = expense(1, 'home', '2026-12-04')
    expect(latestEntries([today, yesterday])[0]).toBe(yesterday)
  })
})

describe('entriesOfCategory', () => {
  it('только траты этой категории, свежие сверху', () => {
    const a = expense(1, 'home', '2026-12-01')
    const b = expense(1, 'home', '2026-12-03')
    const c = expense(1, 'food', '2026-12-04')
    expect(entriesOfCategory([a, b, c], 'home')).toEqual([b, a])
  })
})

describe('подсказки названий', () => {
  const entries = [
    expense(1, 'grocery', '2026-12-01', { name: 'Продукты домой' }),
    expense(1, 'food', '2026-12-02', { name: 'Мороженое' }),
    expense(1, 'grocery', '2026-12-03', { name: 'продукты домой' }),
    expense(1, 'groceryopt', '2026-12-04', { name: 'Продукты к чаю' }),
    income(1, '2026-12-04', { name: 'Зарплата' }),
  ]

  it('ищет по части слова, без повторов, свежие первыми', () => {
    expect(nameSuggestions(entries, 'expense', 'прод')).toEqual(['Продукты к чаю', 'продукты домой'])
  })

  it('не путает траты и доходы', () => {
    expect(nameSuggestions(entries, 'expense', 'зар')).toEqual([])
    expect(nameSuggestions(entries, 'income', 'зар')).toEqual(['Зарплата'])
  })

  it('пустой запрос и точное совпадение не подсказываются', () => {
    expect(nameSuggestions(entries, 'expense', '')).toEqual([])
    expect(nameSuggestions(entries, 'expense', 'Мороженое')).toEqual([])
  })

  it('категория по названию — из последней такой траты', () => {
    expect(lastCategoryForName(entries, 'ПРОДУКТЫ ДОМОЙ')).toBe('grocery')
    expect(lastCategoryForName(entries, 'Новое')).toBeNull()
  })
})
