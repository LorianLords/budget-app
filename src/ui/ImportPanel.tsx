import { useRef, useState, type ChangeEvent } from 'react'
import { importData } from '../data/actions'
import { parseExportText, summarizeData, type DataSummary, type ExportFile } from '../data/exportFile'
import type { ISODate } from '../data/types'
import { formatDateTime, formatDayMonth } from '../lib/dates'
import { formatManat } from '../lib/money'
import { countText, ENTRY_FORMS, EXPENSE_FORMS, INCOME_FORMS } from '../lib/text'

interface Props {
  today: ISODate
  onImported?: (summary: DataSummary) => void
}

/** Импорт: выбрать файл → посмотреть, что в нём → заменить данные. */
export function ImportPanel({ today, onImported }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ file: ExportFile; summary: DataSummary } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0]
    event.target.value = '' // чтобы тот же файл можно было выбрать ещё раз
    if (!picked) return
    setError(null)
    setPreview(null)
    const result = parseExportText(await picked.text())
    if (!result.ok) {
      setError(result.error)
      return
    }
    setPreview({ file: result.file, summary: summarizeData(result.file.data) })
  }

  async function confirm() {
    if (!preview) return
    setBusy(true)
    try {
      await importData(preview.file, today)
      setPreview(null)
      onImported?.(preview.summary)
    } catch (failure) {
      setError(`Импорт не удался: ${failure instanceof Error ? failure.message : failure}`)
    } finally {
      setBusy(false)
    }
  }

  const s = preview?.summary

  return (
    <div className="import">
      <input
        ref={fileInput}
        type="file"
        accept=".json,.txt,application/json,text/plain"
        hidden
        onChange={onPick}
      />
      {!preview && (
        <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
          Выбрать файл
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {preview && s && (
        <div className="preview">
          <p className="preview-title">В файле:</p>
          <ul>
            <li>
              {countText(s.entryCount, ENTRY_FORMS)}: {countText(s.expenseCount, EXPENSE_FORMS)} на{' '}
              {formatManat(s.spent)}, {countText(s.incomeCount, INCOME_FORMS)} на {formatManat(s.income)}
            </li>
            {s.firstDate && s.lastDate && (
              <li>
                Период: {formatDayMonth(s.firstDate)} — {formatDayMonth(s.lastDate)}
              </li>
            )}
            <li>
              Месяцев: {s.monthIds.length}, категорий: {s.categoryCount}
            </li>
            <li>Экспорт от {formatDateTime(Date.parse(preview.file.exportedAt))}</li>
          </ul>
          <p className="muted">Текущие данные заменятся. Перед этим приложение сохранит их копию.</p>
          <div className="btn-row">
            <button type="button" className="btn primary" disabled={busy} onClick={confirm}>
              Заменить данные
            </button>
            <button type="button" className="btn" disabled={busy} onClick={() => setPreview(null)}>
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
