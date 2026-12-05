import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './icons'

/*
 * Кнопка «Назад» на Android должна закрывать открытое окно, а не приложение.
 * Каждое окно (шторка или экран настроек) добавляет шаг в историю браузера.
 * «Назад» закрывает только верхнее окно. Если окно закрыли кнопкой в интерфейсе,
 * мы сами убираем его шаг из истории и не реагируем на это событие.
 *
 * history.back() срабатывает не сразу. Если новое окно открыли, пока наш шаг назад
 * ещё в пути, его шаг в историю добавляется только после этого — иначе браузер
 * перепутает шаги и закроет новое окно.
 */
interface Layer {
  close: () => void
  /** Шаг этого окна уже в истории браузера. */
  pushed: boolean
  closedByBack: boolean
}
const layers: Layer[] = []
/** Сколько наших собственных шагов назад ещё не дошло до браузера. */
let ownBackSteps = 0

function pushStep(layer: Layer) {
  history.pushState({ layer: true }, '')
  layer.pushed = true
}

function onPopState() {
  if (ownBackSteps > 0) {
    ownBackSteps -= 1
    if (ownBackSteps === 0) layers.filter((l) => !l.pushed).forEach(pushStep)
    return
  }
  const top = layers.pop()
  if (top) {
    top.closedByBack = true
    top.close()
  }
}
if (typeof window !== 'undefined') window.addEventListener('popstate', onPopState)

/** Закрывает окно по кнопке «Назад» на телефоне. */
export function useCloseOnBack(onClose: () => void) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const layer: Layer = { close: () => closeRef.current(), pushed: false, closedByBack: false }
    layers.push(layer)
    if (ownBackSteps === 0) pushStep(layer)
    return () => {
      const index = layers.indexOf(layer)
      if (index !== -1) layers.splice(index, 1)
      // Убираем шаг окна из истории, если он там есть и окно закрыли не кнопкой «Назад»
      if (layer.pushed && !layer.closedByBack) {
        ownBackSteps += 1
        history.back()
      }
    }
  }, [])
}

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Нижняя панель с кнопками. Она всегда видна, даже когда открыта клавиатура. */
  footer?: ReactNode
}

/** Окно, которое выезжает снизу. */
export function Sheet({ title, onClose, children, footer }: SheetProps) {
  useCloseOnBack(onClose)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    // Пока окно открыто, страница под ним не прокручивается
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [])

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <CloseIcon />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
