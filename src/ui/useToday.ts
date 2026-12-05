import { useEffect, useState } from 'react'
import { ensureCurrentMonth } from '../data/actions'
import type { ISODate } from '../data/types'
import { toISODate } from '../lib/dates'

/**
 * Сегодняшняя дата. Обновляется, когда приложение снова открывают, и раз в минуту.
 * Если наступил новый месяц, открывает его.
 */
export function useToday(): ISODate {
  const [today, setToday] = useState(() => toISODate(new Date()))

  useEffect(() => {
    const refresh = () => setToday(toISODate(new Date()))
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(refresh, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    void ensureCurrentMonth(today)
  }, [today])

  return today
}
