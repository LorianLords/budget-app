/**
 * Экспорт данных в файл: через «Поделиться» (например, в Telegram) или в «Загрузки».
 */
import { markExported } from '../data/actions'
import { readAllData } from '../data/backups'
import { buildExportFile, exportFileName } from '../data/exportFile'

export type ExportResult = 'shared' | 'downloaded' | 'cancelled'

/** Умеет ли браузер делиться файлами (на Android в Chrome — да). */
export function canShareFiles(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
}

/**
 * how: 'share' — только «Поделиться», 'download' — только в «Загрузки»,
 * 'auto' — «Поделиться», а если браузер не умеет, то в «Загрузки».
 */
export async function exportToFile(how: 'share' | 'download' | 'auto'): Promise<ExportResult> {
  const now = new Date()
  const json = JSON.stringify(buildExportFile(await readAllData(), now), null, 2)
  const name = exportFileName(now)

  if (how !== 'download') {
    const file = shareableFile(json, name)
    if (file) {
      try {
        await navigator.share({ files: [file], title: file.name })
        await markExported()
        return 'shared'
      } catch (error) {
        // Пользователь закрыл окно «Поделиться» — это не ошибка
        if ((error as Error).name === 'AbortError') return 'cancelled'
        if (how === 'share') throw error
      }
    } else if (how === 'share') {
      throw new Error('Этот браузер не умеет делиться файлами. Сохраните файл в «Загрузки».')
    }
  }

  download(json, name)
  await markExported()
  return 'downloaded'
}

/**
 * Chrome на Android делится не любыми файлами: .json может не пройти проверку.
 * Тогда отправляем тот же текст как .txt — импорт понимает оба варианта.
 */
function shareableFile(json: string, name: string): File | null {
  if (!canShareFiles()) return null
  const candidates = [
    new File([json], name, { type: 'application/json' }),
    new File([json], name.replace(/\.json$/, '.txt'), { type: 'text/plain' }),
  ]
  return candidates.find((file) => navigator.canShare({ files: [file] })) ?? null
}

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
