import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { addEntry, deleteEntry, putEntry, updateEntry, validateEntry, type EntryInput } from '../data/actions'
import { db } from '../data/db'
import type { Category, Entry, EntryType, ISODate } from '../data/types'
import { lastCategoryForName, nameSuggestions } from '../lib/calc'
import { firstDayOf, monthIdOf } from '../lib/dates'
import { amountToInput, parseAmount } from '../lib/money'
import { AmountField } from './AmountField'
import { categoryStyle } from './categoryStyle'
import { Sheet } from './Sheet'
import type { NewToast } from './UndoToast'

export type EntryMode = { kind: 'new'; type: EntryType } | { kind: 'edit'; entry: Entry }

interface Props {
  mode: EntryMode
  today: ISODate
  /** Категории в том же порядке, что на главной: свежие первыми. */
  categories: Category[]
  onClose: () => void
  /** Запись сохранена или удалена: закрыть окно и показать «Отменить». */
  onDone: (toast: NewToast) => void
}

/** Кнопка не забирает фокус у поля ввода, поэтому клавиатура не прячется. */
const keepFocus = (event: MouseEvent) => event.preventDefault()

/** Окно ввода и правки траты или дохода. */
export function EntrySheet({ mode, today, categories, onClose, onDone }: Props) {
  const editing = mode.kind === 'edit' ? mode.entry : null
  const type: EntryType = mode.kind === 'edit' ? mode.entry.type : mode.type

  const [amountText, setAmountText] = useState(editing ? amountToInput(editing.amount) : '')
  // Категория заранее не выбрана: её выбирают каждый раз
  const [categoryId, setCategoryId] = useState<string | null>(editing?.categoryId ?? null)
  const [name, setName] = useState(editing?.name ?? '')
  const [date, setDate] = useState(editing?.date ?? today)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  const pastEntries = useLiveQuery(() => db.entries.toArray(), []) ?? []
  const suggestions = useMemo(() => nameSuggestions(pastEntries, type, name), [pastEntries, type, name])

  const input = (): EntryInput => ({ type, amount: parseAmount(amountText), categoryId, name, date })

  async function save(event?: FormEvent) {
    event?.preventDefault()
    const problem = validateEntry(input(), today)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    try {
      if (editing) {
        const previous = await updateEntry(editing.id, input(), today)
        onDone({ message: 'Изменено', undo: () => putEntry(previous) })
      } else {
        const created = await addEntry(input(), today)
        onDone({ message: 'Сохранено', undo: () => deleteEntry(created.id) })
      }
    } catch (failure) {
      setError(`Не удалось сохранить: ${failure instanceof Error ? failure.message : failure}`)
      setBusy(false)
    }
  }

  async function remove() {
    if (!editing) return
    const removed = await deleteEntry(editing.id)
    onDone({ message: 'Удалено', undo: removed ? () => putEntry(removed) : undefined })
  }

  /** Enter на клавиатуре: сохранить, если всё заполнено, иначе просто спрятать клавиатуру. */
  function onEnter(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return
    event.preventDefault()
    if (validateEntry(input(), today) === null) void save()
    else event.target.blur()
  }

  function pickSuggestion(suggestion: string) {
    setName(suggestion)
    if (type === 'expense' && !categoryId) setCategoryId(lastCategoryForName(pastEntries, suggestion))
  }

  const title = editing
    ? type === 'income' ? 'Доход' : 'Трата'
    : type === 'income' ? 'Новый доход' : 'Новая трата'

  const footer = confirmDelete ? (
    <div className="confirm">
      <p>Удалить эту запись?</p>
      <button type="button" className="btn danger" onClick={remove}>
        Удалить
      </button>
      <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>
        Отмена
      </button>
    </div>
  ) : (
    <>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="btn-row">
        {editing && (
          <button type="button" className="btn ghost-danger" onClick={() => setConfirmDelete(true)}>
            Удалить
          </button>
        )}
        <button
          type="submit"
          form="entry-form"
          className="btn primary big grow"
          disabled={busy}
          onMouseDown={keepFocus}
        >
          Сохранить
        </button>
      </div>
    </>
  )

  return (
    <Sheet title={title} onClose={onClose} footer={footer}>
      <form id="entry-form" className="form" onSubmit={save} onKeyDown={onEnter} noValidate>
        <AmountField
          id="entry-amount"
          label="Сумма"
          value={amountText}
          autoFocus={!editing}
          onChange={(value) => {
            setAmountText(value)
            setError(null)
          }}
        />

        <div className="field">
          <label htmlFor="entry-name">{type === 'income' ? 'Откуда' : 'Название'}</label>
          <input
            id="entry-name"
            className="input"
            type="text"
            autoComplete="off"
            enterKeyHint="done"
            placeholder={type === 'income' ? 'Например, зарплата' : 'Необязательно'}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {suggestions.length > 0 && (
            <div className="suggestions">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="suggestion"
                  onMouseDown={keepFocus}
                  onClick={() => pickSuggestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="entry-date">Дата</label>
          <input
            id="entry-date"
            className="input"
            type="date"
            value={date}
            min={firstDayOf(monthIdOf(today))}
            max={today}
            onChange={(event) => {
              setDate(event.target.value || today)
              setError(null)
            }}
          />
        </div>

        {type === 'expense' && (
          <div className="field">
            <span className="field-label" id="entry-category-label">
              Категория
            </span>
            <div className="chips" role="radiogroup" aria-labelledby="entry-category-label">
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={category.id === categoryId}
                  className="chip"
                  style={categoryStyle(category.color)}
                  onMouseDown={keepFocus}
                  onClick={() => {
                    setCategoryId(category.id)
                    setError(null)
                  }}
                >
                  <span className="dot" />
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Sheet>
  )
}
