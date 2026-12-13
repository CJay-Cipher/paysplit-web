import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { controlClass } from './Field'
import type { Option } from './Select'

interface SearchSelectProps {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: Option[]
  placeholder?: string
  loading?: boolean
  disabled?: boolean
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/**
 * Searchable select (ARIA combobox) for long lists such as the 374 banks.
 * Type to filter, arrow keys to move, Enter to choose, Escape to close.
 * A surrounding Modal leaves Escape alone while the list is open (see Modal).
 */
export function SearchSelect({ id, value, onValueChange, options, placeholder = 'Search…', loading, disabled, ...aria }: SearchSelectProps) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const selected = options.find((o) => o.value === value)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options
  }, [options, query])

  // Keep the highlighted row on screen (arrow keys, and the current choice when the list opens).
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active, listId])

  const show = () => {
    if (open) return
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const hide = () => {
    setOpen(false)
    setQuery('')
  }
  const choose = (option: Option) => {
    onValueChange(option.value)
    hide()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) show()
      else setActive((i) => Math.max(0, Math.min(filtered.length - 1, i + 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      if (filtered[active]) choose(filtered[active])
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      hide()
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        disabled={disabled}
        placeholder={loading ? 'Loading…' : (selected?.label ?? placeholder)}
        value={open ? query : (selected?.label ?? '')}
        onFocus={show}
        onClick={show}
        onBlur={hide}
        onChange={(e) => {
          // Typing over a finished choice starts a new search instead of appending to the old name.
          const typed = (e.nativeEvent as InputEvent).data
          setQuery(open ? e.target.value : (typed ?? ''))
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        className={cn(controlClass, 'pr-11')}
        {...aria}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        disabled={disabled}
        // Keep focus in the input, so this button only opens and closes the list.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (open) return hide()
          inputRef.current?.focus()
          show()
        }}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted disabled:cursor-not-allowed"
      >
        {loading ? (
          <Loader2 aria-hidden className="size-5 animate-spin" />
        ) : (
          <ChevronDown aria-hidden className={cn('size-5 transition-transform duration-150', open && 'rotate-180')} />
        )}
      </button>
      {open && (
        <div
          // Stops a click on the list or its scrollbar from blurring the input (which would close the list).
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-control border border-line bg-surface shadow-modal"
        >
          {filtered.length === 0 && (
            <p role="status" className="px-4 py-3 text-sm text-muted">
              No matches
            </p>
          )}
          <ul id={listId} role="listbox" tabIndex={-1} className={cn('menu-scroll max-h-60 overflow-y-auto', filtered.length > 0 && 'p-1.5')}>
            {filtered.map((option, i) => (
              <li
                key={option.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={option.value === value}
                onClick={() => choose(option)}
                onMouseMove={() => i !== active && setActive(i)}
                className={cn(
                  'flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-[15px]',
                  i === active && 'bg-primary-50',
                  option.value === value && 'font-medium',
                )}
              >
                {option.label}
                {option.value === value && <Check className="size-4 shrink-0 text-action-ink" aria-hidden />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
