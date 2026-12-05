import type { Category } from './types'

/** Категории по умолчанию, как в старом калькуляторе. Цвета — в styles.css (--t-<id>). */
const DEFAULT_NAMES: [id: string, name: string][] = [
  ['grocery', 'Продуктовые'],
  ['groceryopt', 'Продуктовое необязательное'],
  ['food', 'Личное питание'],
  ['home', 'Домашние'],
  ['personal', 'Личные'],
  ['project', 'Проектные'],
  ['growth', 'Саморазвитие'],
  ['health', 'Здоровье'],
  ['transport', 'Транспорт'],
  ['pet', 'Питомец'],
  ['family', 'Семья'],
  ['gift', 'Подарки'],
  ['leisure', 'Досуг'],
  ['reserve', 'Резерв'],
]

export const DEFAULT_CATEGORIES: Category[] = DEFAULT_NAMES.map(([id, name], index) => ({
  id,
  name,
  color: id,
  hidden: false,
  order: index + 1,
}))
