import type { MonthTotals } from '../lib/calc'
import { formatNumber, formatUsd } from '../lib/money'
import { PencilIcon } from './icons'

/** Верх главного экрана: остаток сейчас и строка «начало + доходы · потрачено». */
export function Summary({ totals, onEditOpening }: { totals: MonthTotals; onEditOpening: () => void }) {
  return (
    <section className="card hero" aria-label="Остаток">
      <div className="label">Остаток сейчас</div>
      <div className={totals.balance < 0 ? 'hero-amount negative' : 'hero-amount'}>
        {formatNumber(totals.balance)}
        <span className="hero-unit">ман</span>
      </div>
      <div className="hero-usd">{formatUsd(totals.balance)}</div>
      <button type="button" className="hero-flow" onClick={onEditOpening} title="Изменить начальный остаток">
        <span>
          начало <b>{formatNumber(totals.opening)}</b>
        </span>
        <span>
          + доходы <b>{formatNumber(totals.income)}</b>
        </span>
        <span>
          · потрачено <b>{formatNumber(totals.spent)}</b>
        </span>
        <PencilIcon />
      </button>
    </section>
  )
}
