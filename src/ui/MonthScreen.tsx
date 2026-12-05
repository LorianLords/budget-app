import type { Category, Entry, EntryType, ISODate, Month, Settings } from '../data/types'
import { categoryStats, latestEntries, monthTotals } from '../lib/calc'
import { daysBetween, monthIdOf, monthTitle } from '../lib/dates'
import { ExportReminder, UpdateBanner } from './Banners'
import { CategoryList } from './CategoryList'
import { EntryRow } from './EntryRow'
import { GearIcon } from './icons'
import { Summary } from './Summary'
import type { PwaUpdate } from './usePwaUpdate'

/** Напоминать об экспорте, если его не было столько дней. */
const EXPORT_REMIND_DAYS = 7

interface Props {
  today: ISODate
  month: Month
  entries: Entry[]
  categories: Category[]
  settings: Settings
  update: PwaUpdate
  onAdd: (type: EntryType) => void
  onOpenEntry: (entry: Entry) => void
  onEditOpening: () => void
  onOpenSettings: () => void
  onExport: () => void
}

/** Главный экран: «сколько у меня осталось» и быстрый ввод. */
export function MonthScreen(props: Props) {
  const { today, month, entries, categories, settings, update } = props
  const totals = monthTotals(entries, month.openingBalance)
  const { active, unused } = categoryStats(categories, entries)
  const latest = latestEntries(entries)
  const categoryById = new Map(categories.map((c) => [c.id, c]))

  const exportedOrStarted = settings.lastExportAt ?? settings.setupAt
  const daysSinceExport = exportedOrStarted ? daysBetween(exportedOrStarted, Date.now()) : 0
  const remindExport = entries.length > 0 && daysSinceExport >= EXPORT_REMIND_DAYS

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="topbar-title">{monthTitle(monthIdOf(today))}</h1>
        <button type="button" className="icon-btn" onClick={props.onOpenSettings} aria-label="Настройки">
          <GearIcon />
        </button>
      </header>

      <main className="content with-actions">
        {update.available && <UpdateBanner onUpdate={update.apply} />}
        {remindExport && (
          <ExportReminder days={daysSinceExport} never={!settings.lastExportAt} onExport={props.onExport} />
        )}

        <Summary totals={totals} onEditOpening={props.onEditOpening} />

        <section className="block">
          <h2 className="block-title">Последние</h2>
          {latest.length > 0 ? (
            <ul className="card list">
              {latest.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  category={categoryById.get(entry.categoryId ?? '')}
                  today={today}
                  onOpen={props.onOpenEntry}
                />
              ))}
            </ul>
          ) : (
            <p className="empty">Пока нет записей. Нажмите «+ Трата» внизу.</p>
          )}
        </section>

        <section className="block">
          <h2 className="block-title">Категории</h2>
          <CategoryList
            active={active}
            unused={unused}
            entries={entries}
            today={today}
            onOpenEntry={props.onOpenEntry}
          />
        </section>
      </main>

      <div className="actions">
        <button type="button" className="btn-add-income" onClick={() => props.onAdd('income')}>
          + Доход
        </button>
        <button type="button" className="btn-add-expense" onClick={() => props.onAdd('expense')}>
          + Трата
        </button>
      </div>
    </div>
  )
}
