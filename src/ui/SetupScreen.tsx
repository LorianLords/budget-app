import { useState, type FormEvent } from 'react'
import { completeSetup } from '../data/actions'
import { toISODate } from '../lib/dates'
import { parseAmount } from '../lib/money'
import { AmountField } from './AmountField'
import { ImportPanel } from './ImportPanel'

/** Первый запуск: сколько денег сейчас, или перенос данных из файла. */
export function SetupScreen() {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function start(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(text)
    if (amount === null) {
      setError('Введите сумму, например 4 000 или 0')
      return
    }
    await completeSetup(amount, toISODate(new Date()))
  }

  return (
    <main className="setup">
      <div>
        <h1>Бюджет</h1>
        <p className="setup-lead">
          Траты и доходы текущего месяца. Работает без интернета, данные хранятся только на этом телефоне.
        </p>
      </div>

      <form className="form" onSubmit={start} noValidate>
        <AmountField
          id="setup-amount"
          label="Сколько денег у вас сейчас?"
          value={text}
          onChange={(value) => {
            setText(value)
            setError(null)
          }}
        />
        <p className="muted">Это начальный остаток месяца. Его можно поправить потом на главном экране.</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary big wide">
          Начать
        </button>
      </form>

      <section className="section">
        <h2 className="block-title">Переезжаете с другого телефона?</h2>
        <div className="card section-card">
          <p className="muted">Загрузите файл экспорта — данные перенесутся целиком.</p>
          <ImportPanel today={toISODate(new Date())} />
        </div>
      </section>
    </main>
  )
}
