import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'

interface SearchBoxProps {
  label: string
  placeholder?: string
  onSearch: (value: string) => void
  className?: string
}

/** Search field that waits for a pause in typing before it asks the server. */
export function SearchBox({ label, placeholder = 'Search', onSearch, className }: SearchBoxProps) {
  const [value, setValue] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => onSearch(value.trim()), 350)
    return () => window.clearTimeout(timer)
  }, [value, onSearch])
  return (
    <div className={cn('relative', className)}>
      <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-10 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-muted hover:border-gray-300 focus:border-primary-600 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary-700"
      />
    </div>
  )
}
