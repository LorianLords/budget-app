import type { Tenge } from '../data/types'

/** Фиксированный справочный курс: 18 манат за 1 доллар. В приложении не меняется. */
export const USD_RATE = 18

/**
 * Разбирает сумму, введённую пользователем, в тенге.
 * Понимает запятую и точку, пробелы между разрядами: «12,5», «12.50», «1 240».
 * Пустая строка, буквы, минус, больше двух знаков после запятой → null.
 */
export function parseAmount(text: string): Tenge | null {
  const cleaned = text.replace(/[\s ]/g, '').replace(',', '.')
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(cleaned)) return null
  const [whole, fraction = ''] = cleaned.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

/** Тенге → текст для поля ввода: 124000 → «1240», 12350 → «123,50». */
export function amountToInput(amount: Tenge): string {
  const whole = Math.trunc(amount / 100)
  const fraction = amount % 100
  return fraction === 0 ? String(whole) : `${whole},${String(fraction).padStart(2, '0')}`
}

const wholeFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const fractionFormat = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 124000 → «1 240», 12350 → «123,50», −30000 → «−300». Без «ман». */
export function formatNumber(amount: Tenge): string {
  const manat = Math.abs(amount) / 100
  const text = amount % 100 === 0 ? wholeFormat.format(manat) : fractionFormat.format(manat)
  return (amount < 0 ? '−' : '') + text
}

/** 124000 → «1 240 ман». */
export function formatManat(amount: Tenge): string {
  return `${formatNumber(amount)} ман`
}

/** Сумма записи со знаком: трата «−120», доход «+500». */
export function formatSigned(amount: Tenge, type: 'expense' | 'income'): string {
  return (type === 'expense' ? '−' : '+') + formatNumber(amount)
}

/** Справочный пересчёт в доллары: 360000 → «≈ $200», 5000 → «≈ $2,78». */
export function formatUsd(amount: Tenge): string {
  const usd = Math.abs(amount) / 100 / USD_RATE
  const digits = usd < 10 ? 2 : 0
  const text = usd.toLocaleString('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `≈ ${amount < 0 ? '−' : ''}$${text}`
}
