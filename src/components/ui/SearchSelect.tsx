import { useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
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

  const choose = (option: Option) => {
    onValueChange(option.value)
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && open && filtered[active]) {
      e.preventDefault()
      choose(filtered[active])
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation() // keep an enclosing modal open
      setOpen(false)
      setQuery('')
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        disabled={disabled}
        placeholder={loading ? 'Loading…' : (selected?.label ?? placeholder)}
        value={open ? query : (selected?.label ?? '')}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        className={cn(controlClass, 'pr-11', !selected && !open && 'placeholder:text-muted')}
        {...aria}
      />
      <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-60 w-full overflow-y-auto rounded-control border border-line bg-surface p-1.5 shadow-modal"
        >
          {filtered.length === 0 && <li className="px-3 py-3 text-sm text-muted">No matches</li>}
          {filtered.map((option, i) => (
            <li
              key={option.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={option.value === value}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(option)
              }}
              onMouseEnter={() => setActive(i)}
              className={cn('flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-[15px]', i === active && 'bg-primary-50')}
            >
              {option.label}
              {option.value === value && <Check className="size-4 text-action-ink" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
