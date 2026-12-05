import { useState } from 'react'
import type { Category, Entry, ISODate } from '../data/types'
import { entriesOfCategory, type CategoryStat } from '../lib/calc'
import { formatNumber } from '../lib/money'
import { countText, EXPENSE_FORMS } from '../lib/text'
import { categoryStyle } from './categoryStyle'
import { EntryRow } from './EntryRow'
import { ChevronIcon } from './icons'

interface Props {
  active: CategoryStat[]
  unused: Category[]
  entries: Entry[]
  today: ISODate
  onOpenEntry: (entry: Entry) => void
}

/** Категории месяца: свежие сверху, нажатие раскрывает траты. Внизу — категории без трат. */
export function CategoryList({ active, unused, entries, today, onOpenEntry }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <>
      {active.length > 0 ? (
        <ul className="card list">
          {active.map(({ category, total, count }) => {
            const isOpen = openId === category.id
            return (
              <li key={category.id} style={categoryStyle(category.color)}>
                <button
                  type="button"
                  className="cat-row"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : category.id)}
                >
                  <span className="cat-swatch" />
                  <span className="cat-main">
                    <span className="cat-name">{category.name}</span>
                    <span className="cat-count">{countText(count, EXPENSE_FORMS)}</span>
                  </span>
                  <span className="cat-sum">{formatNumber(total)}</span>
                  <ChevronIcon />
                </button>
                {isOpen && (
                  <ul className="list cat-entries">
                    {entriesOfCategory(entries, category.id).map((entry) => (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        category={category}
                        today={today}
                        onOpen={onOpenEntry}
                        showCategory={false}
                      />
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="empty">Трат в этом месяце ещё нет.</p>
      )}

      {unused.length > 0 && (
        <div className="unused">
          <div className="unused-title">Без трат в этом месяце</div>
          <div className="unused-list">
            {unused.map((category) => (
              <span key={category.id} className="unused-chip" style={categoryStyle(category.color)}>
                <span className="dot" />
                {category.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
