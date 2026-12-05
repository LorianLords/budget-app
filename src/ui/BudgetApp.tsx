import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { entriesOfMonth, markVersionSeen } from '../data/actions'
import { db } from '../data/db'
import type { EntryType, Settings } from '../data/types'
import { categoriesForPicker } from '../lib/calc'
import { monthIdOf } from '../lib/dates'
import { CHANGELOG, releasesSince, type Release } from '../version'
import { EntrySheet, type EntryMode } from './EntrySheet'
import { exportToFile } from './fileTransfer'
import { MonthScreen } from './MonthScreen'
import { OpeningBalanceSheet } from './OpeningBalanceSheet'
import { SettingsScreen } from './SettingsScreen'
import { UndoToast, type NewToast, type ToastData } from './UndoToast'
import type { PwaUpdate } from './usePwaUpdate'
import { useToday } from './useToday'
import { WhatsNewSheet } from './WhatsNewSheet'

/** Окно поверх экрана. Одновременно открыто не больше одного. */
type Overlay =
  | { kind: 'entry'; mode: EntryMode }
  | { kind: 'opening' }
  | { kind: 'changelog'; releases: Release[] }
  | null

/** Основное приложение после первого запуска. */
export function BudgetApp({ settings, update }: { settings: Settings; update: PwaUpdate }) {
  const today = useToday()
  const monthId = monthIdOf(today)

  const data = useLiveQuery(async () => {
    const [month, entries, categories] = await Promise.all([
      db.months.get(monthId),
      entriesOfMonth(monthId),
      db.categories.orderBy('order').toArray(),
    ])
    return { month, entries, categories }
  }, [monthId])

  const [screen, setScreen] = useState<'month' | 'settings'>('month')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (next: NewToast) => setToast({ ...next, id: Date.now() })
  const closeOverlayWith = (next: NewToast) => {
    setOverlay(null)
    showToast(next)
  }

  async function quickExport() {
    try {
      const result = await exportToFile('auto')
      if (result === 'downloaded') showToast({ message: 'Файл сохранён в «Загрузки»' })
      if (result === 'shared') showToast({ message: 'Файл экспорта отправлен' })
    } catch (error) {
      showToast({ message: `Экспорт не удался: ${error instanceof Error ? error.message : error}` })
    }
  }

  // Новый месяц открывается в useToday; пока это происходит, показываем пустой экран
  if (!data?.month) return <div className="splash" />
  const { month, entries, categories } = data

  // «Что нового» показывается один раз после обновления
  const unseen = releasesSince(settings.lastSeenVersion)
  const autoChangelog = unseen.length > 0 && overlay === null && screen === 'month'

  return (
    <>
      {screen === 'month' ? (
        <MonthScreen
          today={today}
          month={month}
          entries={entries}
          categories={categories}
          settings={settings}
          update={update}
          onAdd={(type: EntryType) => setOverlay({ kind: 'entry', mode: { kind: 'new', type } })}
          onOpenEntry={(entry) => setOverlay({ kind: 'entry', mode: { kind: 'edit', entry } })}
          onEditOpening={() => setOverlay({ kind: 'opening' })}
          onOpenSettings={() => setScreen('settings')}
          onExport={quickExport}
        />
      ) : (
        <SettingsScreen
          settings={settings}
          today={today}
          onBack={() => setScreen('month')}
          onShowChangelog={() => setOverlay({ kind: 'changelog', releases: CHANGELOG })}
          notify={(message) => showToast({ message })}
        />
      )}

      {overlay?.kind === 'entry' && (
        <EntrySheet
          mode={overlay.mode}
          today={today}
          categories={categoriesForPicker(categories, entries)}
          onClose={() => setOverlay(null)}
          onDone={closeOverlayWith}
        />
      )}
      {overlay?.kind === 'opening' && (
        <OpeningBalanceSheet month={month} onClose={() => setOverlay(null)} onDone={closeOverlayWith} />
      )}
      {overlay?.kind === 'changelog' && (
        <WhatsNewSheet
          releases={overlay.releases}
          onClose={() => {
            setOverlay(null)
            void markVersionSeen()
          }}
        />
      )}
      {autoChangelog && <WhatsNewSheet releases={unseen} onClose={() => void markVersionSeen()} />}

      {toast && <UndoToast toast={toast} low={screen === 'settings'} onClose={() => setToast(null)} />}
    </>
  )
}
