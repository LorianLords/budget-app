import type { Category, Entry, ISODate } from '../data/types'
import { formatEntryDate } from '../lib/dates'
import { formatSigned } from '../lib/money'
import { categoryStyle } from './categoryStyle'

interface Props {
  entry: Entry
  category: Category | undefined
  today: ISODate
  onOpen: (entry: Entry) => void
  /** Внутри раскрытой категории её название не повторяем. */
  showCategory?: boolean
}

/** Строка записи: название, категория и дата, сумма. Нажатие открывает правку. */
export function EntryRow({ entry, category, today, onOpen, showCategory = true }: Props) {
  const date = formatEntryDate(entry.date, today)
  const isIncome = entry.type === 'income'

  let title: string
  let details: string
  if (isIncome) {
    title = entry.name || 'Доход'
    details = entry.name ? `Доход · ${date}` : date
  } else if (entry.name) {
    title = entry.name
    details = showCategory && category ? `${category.name} · ${date}` : date
  } else {
    title = showCategory ? (category?.name ?? 'Трата') : 'Без названия'
    details = date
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
          <span className="entry-sub">{details}</span>
        </span>
        <span className={isIncome ? 'entry-amount income' : 'entry-amount'}>
          {formatSigned(entry.amount, entry.type)}
        </span>
      </button>
    </li>
  )
}
