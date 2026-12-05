import { useRegisterSW } from 'virtual:pwa-register/react'
import { createBackup } from '../data/backups'

export interface PwaUpdate {
  /** Новая версия скачана и ждёт перезапуска. */
  available: boolean
  /** Сохраняет копию данных и перезапускает приложение в новой версии. */
  apply: () => Promise<void>
}

const CHECK_EVERY_MS = 60 * 60 * 1000

export function usePwaUpdate(): PwaUpdate {
  const {
    needRefresh: [available],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // Без интернета (или без VPN) проверка просто не пройдёт — приложение работает дальше
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {})
      }
      setInterval(check, CHECK_EVERY_MS)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })

  async function apply() {
    try {
      await createBackup('before-update')
    } catch {
      // База не открылась (например, ошибка запуска) — обновляемся без копии, это и есть лечение
    }
    await updateServiceWorker(true)
  }

  return { available, apply }
}
