import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface SearchBoxProps {
  label: string
  placeholder?: string
  onSearch: (value: string) => void
  className?: string
  /** The search already in force, for a box that is put back on screen */
  defaultValue?: string
}

/** Search field that waits for a pause in typing before it asks the server. */
export function SearchBox({ label, placeholder = 'Search', onSearch, className, defaultValue = '' }: SearchBoxProps) {
  const [value, setValue] = useState(defaultValue)
  // The search in force can change from outside while the box stays on screen (a menu link back to the same page).
  const [seen, setSeen] = useState(defaultValue)
  if (seen !== defaultValue) {
    setSeen(defaultValue)
    if (defaultValue.trim() !== value.trim()) setValue(defaultValue)
  }
  // Only a change of text is a new search. Pages hand over a new callback on every render, and searching again
  // for the same text would send them back to page 1.
  const send = useRef(onSearch)
  const sent = useRef(defaultValue.trim())
  useEffect(() => {
    send.current = onSearch
  })
  useEffect(() => {
    sent.current = defaultValue.trim()
  }, [defaultValue])
  useEffect(() => {
    const next = value.trim()
    if (next === sent.current) return
    const timer = window.setTimeout(() => {
      sent.current = next
      send.current(next)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [value])
  return (
    <div className={cn('relative', className)}>
      <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-10 w-full rounded-full [&::-webkit-search-cancel-button]:hidden border border-line bg-surface pl-10 pr-10 text-base sm:text-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted focus:shadow-[0_0_0_4px_rgb(10_122_197/0.12)] hover:border-gray-300 focus:border-primary-600 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary-700"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setValue('')}
          className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-gray-50 hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}
