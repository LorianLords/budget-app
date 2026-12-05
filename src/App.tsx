import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db } from './data/db'
import { describeStartupError, startApp, STEP_LABELS, type StartupStep } from './data/startup'
import { UpdateBanner } from './ui/Banners'
import { BudgetApp } from './ui/BudgetApp'
import { SetupScreen } from './ui/SetupScreen'
import { usePwaUpdate, type PwaUpdate } from './ui/usePwaUpdate'

type Status =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string }
  | { kind: 'stuck'; step: StartupStep | null }

/**
 * Если за это время запуск не закончился, считаем, что он завис.
 * Так бывало после перезагрузки страницы: браузер не отвечал на открытие базы.
 */
const STARTUP_TIMEOUT_MS = 8000
/** Метка «уже перезапускались сами» — чтобы не перезапускаться по кругу. */
const AUTO_RELOAD_KEY = 'budget-startup-reloaded'

export function App() {
  const [status, setStatus] = useState<Status>({ kind: 'loading' })
  const step = useRef<StartupStep | null>(null)
  const update = usePwaUpdate()

  useEffect(() => {
    let finished = false
    const timer = setTimeout(() => {
      if (finished) return
      // Первый раз перезапускаемся сами, второй раз показываем экран с кнопкой
      if (!sessionStorage.getItem(AUTO_RELOAD_KEY)) {
        sessionStorage.setItem(AUTO_RELOAD_KEY, '1')
        location.reload()
      } else {
        setStatus({ kind: 'stuck', step: step.current })
      }
    }, STARTUP_TIMEOUT_MS)

    startApp(new Date(), (current) => (step.current = current))
      .then(
        () => {
          sessionStorage.removeItem(AUTO_RELOAD_KEY)
          setStatus({ kind: 'ready' })
        },
        (error) => setStatus({ kind: 'error', message: describeStartupError(error) }),
      )
      .finally(() => {
        finished = true
        clearTimeout(timer)
      })
  }, [])

  if (status.kind === 'loading') return <div className="splash">Бюджет</div>
  if (status.kind === 'error') return <StartupError message={status.message} update={update} />
  if (status.kind === 'stuck') return <StartupStuck step={status.step} />
  return <Ready update={update} />
}

/** База открыта: первый запуск или основной экран. */
function Ready({ update }: { update: PwaUpdate }) {
  const settings = useLiveQuery(() => db.settings.get('main'))
  if (!settings) return null
  if (!settings.setupDone) return <SetupScreen />
  return <BudgetApp settings={settings} update={update} />
}

function StartupError({ message, update }: { message: string; update: PwaUpdate }) {
  return (
    <main className="setup">
      <h1>Бюджет</h1>
      <p className="form-error">{message}</p>
      {update.available && <UpdateBanner onUpdate={update.apply} />}
    </main>
  )
}

/** Запуск завис. Данные при этом не меняются, перезапуск безопасен. */
function StartupStuck({ step }: { step: StartupStep | null }) {
  return (
    <main className="setup">
      <h1>Бюджет</h1>
      <p>
        Приложение не запустилось{step ? ` (шаг: ${STEP_LABELS[step]})` : ''}. Данные не пропали.
      </p>
      <button type="button" className="btn primary big" onClick={() => location.reload()}>
        Перезапустить
      </button>
      <p className="muted">Если не помогло — закройте приложение из списка недавних и откройте снова.</p>
    </main>
  )
}
