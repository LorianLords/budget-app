import type { CSSProperties } from 'react'

/** Задаёт CSS-переменную --c с цветом категории. Цвета описаны в styles.css (--t-<ключ>). */
export function categoryStyle(color: string | null | undefined): CSSProperties {
  return { '--c': color ? `var(--t-${color})` : 'var(--income)' } as CSSProperties
}
