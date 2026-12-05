import { useEffect, useRef } from 'react'

export interface ToastData {
  id: number
  message: string
  /** Если есть — у сообщения кнопка «Отменить». */
  undo?: () => Promise<unknown>
}

export type NewToast = Omit<ToastData, 'id'>

/** Сколько секунд видна кнопка «Отменить». */
const TOAST_MS = 5000

/** Сообщение внизу экрана: «Сохранено · Отменить». Само исчезает через 5 секунд. */
export function UndoToast({ toast, onClose, low }: { toast: ToastData; onClose: () => void; low?: boolean }) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const timer = setTimeout(() => closeRef.current(), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast.id])

  async function undo() {
    await toast.undo?.()
    onClose()
  }

  return (
    <div className={low ? 'toast low' : 'toast'} role="status">
      <span>{toast.message}</span>
      {toast.undo && (
        <button type="button" onClick={undo}>
          Отменить
        </button>
      )}
    </div>
  )
}
