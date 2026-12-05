import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './data/db'
import { describeStartupError, startApp } from './data/startup'
import { UpdateBanner } from './ui/Banners'
import { BudgetApp } from './ui/BudgetApp'
import { SetupScreen } from './ui/SetupScreen'
import { usePwaUpdate, type PwaUpdate } from './ui/usePwaUpdate'

type Status = { kind: 'loading' } | { kind: 'ready' } | { kind: 'error'; message: string }

export function App() {
  const [status, setStatus] = useState<Status>({ kind: 'loading' })
  const update = usePwaUpdate()

  useEffect(() => {
    startApp().then(
      () => setStatus({ kind: 'ready' }),
      (error) => setStatus({ kind: 'error', message: describeStartupError(error) }),
    )
  }, [])

  if (status.kind === 'loading') return <div className="splash">Бюджет</div>
  if (status.kind === 'error') return <StartupError message={status.message} update={update} />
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
