import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { restoreBackup } from '../data/actions'
import { listBackups, REASON_LABELS } from '../data/backups'
import type { ISODate } from '../data/types'
import { formatDateTime } from '../lib/dates'
import { countText, ENTRY_FORMS } from '../lib/text'

/** Список копий внутри приложения с кнопкой «Восстановить». */
export function BackupList({ today, notify }: { today: ISODate; notify: (message: string) => void }) {
  const backups = useLiveQuery(listBackups, [])
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!backups) return null
  if (backups.length === 0) {
    return <p className="empty">Копий пока нет. Приложение делает копию раз в день при открытии.</p>
  }

  async function restore(id: number) {
    setError(null)
    try {
      await restoreBackup(id, today)
      setConfirmId(null)
      notify('Данные восстановлены из копии')
    } catch (failure) {
      setError(`Не удалось восстановить: ${failure instanceof Error ? failure.message : failure}`)
    }
  }

  return (
    <div className="card">
      <ul className="list">
        {backups.map((backup) => {
          const id = backup.id!
          const entryCount = backup.file.data.entries?.length ?? 0
          return (
            <li key={id}>
              <div className="backup-item">
                <div className="backup-main">
                  <div>{formatDateTime(backup.createdAt)}</div>
                  <div className="entry-sub">
                    {REASON_LABELS[backup.reason]} · {countText(entryCount, ENTRY_FORMS)}
                  </div>
                </div>
                {confirmId !== id && (
                  <button type="button" className="btn" onClick={() => setConfirmId(id)}>
                    Восстановить
                  </button>
                )}
              </div>
              {confirmId === id && (
                <div className="backup-confirm">
                  <p className="muted">
                    Текущие данные заменятся данными из этой копии. Перед этим сохранится копия текущих.
                  </p>
                  <div className="btn-row">
                    <button type="button" className="btn primary" onClick={() => restore(id)}>
                      Восстановить
                    </button>
                    <button type="button" className="btn" onClick={() => setConfirmId(null)}>
                      Отмена
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {error && <p className="form-error pad">{error}</p>}
      <p className="muted pad">Копии лежат в этом браузере. Очистка данных Chrome удалит и их.</p>
    </div>
  )
}
