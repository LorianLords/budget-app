import { formatUsd, parseAmount } from '../lib/money'

interface Props {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
}

/** Крупное поле суммы в манатах с цифровой клавиатурой и пересчётом в доллары. */
export function AmountField({ id, label, value, onChange, autoFocus }: Props) {
  const amount = parseAmount(value)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="amount-box">
        <input
          id={id}
          className="amount-input"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="0"
          value={value}
          autoFocus={autoFocus}
          onChange={(event) => onChange(event.target.value)}
        />
        <span className="amount-unit">ман</span>
      </div>
      <div className="amount-usd">{amount ? formatUsd(amount) : ''}</div>
    </div>
  )
}
