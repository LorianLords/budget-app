import type { Category, Entry } from '../data/types'
import { formatEntryDate } from '../lib/dates'
import { formatSigned } from '../lib/money'
import { categoryStyle } from './categoryStyle'

interface Props {
  entry: Entry
  category: Category | undefined
  onOpen: (entry: Entry) => void
  /** Внутри раскрытой категории её название не повторяем. */
  showCategory?: boolean
}

/**
 * Строка записи. Слева — название и категория, справа — сумма и под ней дата.
 * Нажатие открывает правку.
 */
export function EntryRow({ entry, category, onOpen, showCategory = true }: Props) {
  const isIncome = entry.type === 'income'

  let title: string
  let details: string | null
  if (isIncome) {
    title = entry.name || 'Доход'
    details = entry.name ? 'Доход' : null
  } else if (entry.name) {
    title = entry.name
    details = showCategory && category ? category.name : null
  } else {
    title = showCategory ? (category?.name ?? 'Трата') : 'Без названия'
    details = null
  }

  return (
    <li>
      <button
        type="button"
        className="entry-row"
        style={categoryStyle(isIncome ? null : category?.color)}
        onClick={() => onOpen(entry)}
      >
        <span className="dot" />
        <span className="entry-main">
          <span className="entry-title">{title}</span>
          {details && <span className="entry-sub">{details}</span>}
        </span>
        <span className="entry-side">
          <span className={isIncome ? 'entry-amount income' : 'entry-amount'}>
            {formatSigned(entry.amount, entry.type)}
          </span>
          <span className="entry-date">{formatEntryDate(entry.date)}</span>
        </span>
      </button>
    </li>
  )
}
