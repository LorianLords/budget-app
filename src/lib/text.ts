/**
 * Русское склонение после числа: plural(5, ['трата', 'траты', 'трат']) → 'трат'.
 */
export function plural(n: number, forms: [one: string, few: string, many: string]): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

/** «5 трат», «1 запись». */
export function countText(n: number, forms: [string, string, string]): string {
  return `${n} ${plural(n, forms)}`
}

export const ENTRY_FORMS: [string, string, string] = ['запись', 'записи', 'записей']
export const EXPENSE_FORMS: [string, string, string] = ['трата', 'траты', 'трат']
export const INCOME_FORMS: [string, string, string] = ['доход', 'дохода', 'доходов']
