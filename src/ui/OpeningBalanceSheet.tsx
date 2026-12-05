import { useState, type FormEvent } from 'react'
import { setOpeningBalance } from '../data/actions'
import type { Month } from '../data/types'
import { firstDayOf, formatDayMonth } from '../lib/dates'
import { amountToInput, parseAmount } from '../lib/money'
import { AmountField } from './AmountField'
import { Sheet } from './Sheet'
import type { NewToast } from './UndoToast'

interface Props {
  month: Month
  onClose: () => void
  onDone: (toast: NewToast) => void
}

/** Правка начального остатка месяца. */
export function OpeningBalanceSheet({ month, onClose, onDone }: Props) {
  const [text, setText] = useState(amountToInput(month.openingBalance))
  const [error, setError] = useState<string | null>(null)

  async function save(event?: FormEvent) {
    event?.preventDefault()
    const amount = parseAmount(text)
    if (amount === null) {
      setError('Введите сумму, например 4 000 или 0')
      return
    }
    const previous = await setOpeningBalance(month.id, amount)
    onDone({ message: 'Начальный остаток изменён', undo: () => setOpeningBalance(month.id, previous) })
  }

  const footer = (
    <>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" form="opening-form" className="btn primary big grow">
        Сохранить
      </button>
    </>
  )

  return (
    <Sheet title={`Остаток на ${formatDayMonth(firstDayOf(month.id))}`} onClose={onClose} footer={footer}>
      <form id="opening-form" className="form" onSubmit={save} noValidate>
        <AmountField
          id="opening-amount"
          label="Сколько денег было на начало месяца"
          value={text}
          autoFocus
          onChange={(value) => {
            setText(value)
            setError(null)
          }}
        />
        <p className="muted">Остаток сейчас = начальный остаток + доходы − траты.</p>
      </form>
    </Sheet>
  )
}
