import { useEffect, useState } from 'react'
import type { ISODate, Settings } from '../data/types'
import { formatDateTime } from '../lib/dates'
import { countText, ENTRY_FORMS } from '../lib/text'
import { APP_VERSION, shortVersion } from '../version'
import { BackupList } from './BackupList'
import { canShareFiles, exportToFile } from './fileTransfer'
import { BackIcon } from './icons'
import { ImportPanel } from './ImportPanel'
import { useCloseOnBack } from './Sheet'

interface Props {
  settings: Settings
  today: ISODate
  onBack: () => void
  onShowChangelog: () => void
  notify: (message: string) => void
}

/** Настройки: экспорт, импорт, копии, хранилище, версия. */
export function SettingsScreen({ settings, today, onBack, onShowChangelog, notify }: Props) {
  useCloseOnBack(onBack)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const canShare = canShareFiles()

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null))
  }, [])

  async function doExport(how: 'share' | 'download') {
    setExportError(null)
    try {
      const result = await exportToFile(how)
      if (result === 'downloaded') notify('Файл сохранён в «Загрузки»')
      if (result === 'shared') notify('Файл экспорта отправлен')
    } catch (error) {
      setExportError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Назад">
          <BackIcon />
        </button>
        <h1 className="topbar-title">Настройки</h1>
      </header>

      <main className="content">
        <section className="section">
          <h2 className="block-title">Экспорт</h2>
          <div className="card section-card">
            <p>
              {settings.lastExportAt
                ? `Последний экспорт: ${formatDateTime(settings.lastExportAt)}`
                : 'Экспорт ещё не делали.'}
            </p>
            <p className="muted">
              Файл — единственная защита от очистки данных Chrome. Сохраняйте его хотя бы раз в неделю.
            </p>
            <div className="btn-col">
              {canShare && (
                <button type="button" className="btn primary" onClick={() => doExport('share')}>
                  Поделиться файлом
                </button>
              )}
              <button
                type="button"
                className={canShare ? 'btn' : 'btn primary'}
                onClick={() => doExport('download')}
              >
                Сохранить в «Загрузки»
              </button>
            </div>
            {exportError && <p className="form-error">{exportError}</p>}
          </div>
        </section>

        <section className="section">
          <h2 className="block-title">Импорт</h2>
          <div className="card section-card">
            <p className="muted">
              Загрузить данные из файла экспорта. Сначала приложение покажет, что в файле.
            </p>
            <ImportPanel
              today={today}
              onImported={(summary) => notify(`Загружено: ${countText(summary.entryCount, ENTRY_FORMS)}`)}
            />
          </div>
        </section>

        <section className="section">
          <h2 className="block-title">Копии в приложении</h2>
          <BackupList today={today} notify={notify} />
        </section>

        <section className="section">
          <h2 className="block-title">Хранилище</h2>
          <div className="card section-card">
            <p>
              {persisted === true && 'Постоянное: Chrome не удалит данные сам.'}
              {persisted === false &&
                'Обычное: при нехватке места Chrome может удалить данные. Установите приложение на главный экран и делайте экспорт.'}
              {persisted === null && 'Не удалось узнать тип хранилища.'}
            </p>
          </div>
        </section>

        <section className="section">
          <h2 className="block-title">О приложении</h2>
          <div className="card section-card">
            <p>Версия {shortVersion(APP_VERSION)}</p>
            <button type="button" className="btn" onClick={onShowChangelog}>
              Что нового
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
