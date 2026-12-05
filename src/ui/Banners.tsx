import { useState } from 'react'
import { countText } from '../lib/text'

/** Плашка «Доступна новая версия». */
export function UpdateBanner({ onUpdate }: { onUpdate: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="banner info">
      <p>Доступна новая версия приложения.</p>
      <button
        type="button"
        className="btn primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await onUpdate()
        }}
      >
        Обновить
      </button>
    </div>
  )
}

const DAY_FORMS: [string, string, string] = ['день', 'дня', 'дней']

/** Напоминание раз в неделю сохранить файл экспорта. */
export function ExportReminder({ days, never, onExport }: { days: number; never: boolean; onExport: () => void }) {
  return (
    <div className="banner">
      <p>
        {never ? 'Экспорт ещё не делали.' : `Последний экспорт — ${countText(days, DAY_FORMS)} назад.`} Сохраните
        файл на случай очистки браузера.
      </p>
      <button type="button" className="btn" onClick={onExport}>
        Экспорт
      </button>
    </div>
  )
}
