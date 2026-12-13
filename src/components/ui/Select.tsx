import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'
import { controlClass } from './Field'

export interface Option {
  value: string
  label: string
  /** Small coloured dot (e.g. wallet accent colours) */
  swatch?: string
  disabled?: boolean
}

interface SelectProps {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: Option[]
  placeholder?: string
  disabled?: boolean
  /** `sm` is the pill used for filters on a card, beside a Segmented. */
  size?: 'sm' | 'md'
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'aria-label'?: string
}

const compactClass =
  'h-10 w-full rounded-full border border-line bg-surface pl-3.5 pr-3 text-[13px] font-medium text-ink transition-[border-color,box-shadow] duration-150 hover:border-gray-300 ' +
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-700 disabled:bg-gray-50 disabled:text-muted'

const enabledOptions = '[role="option"]:not([aria-disabled="true"])'

/**
 * Pick one from a short list (ARIA combobox with a listbox). Built on a popover, so it stays open when a phone's
 * keyboard or address bar resizes the page. A tap outside, or on the field again, only closes it.
 */
export function Select({ id, value, onValueChange, options, placeholder = 'Select…', disabled, size = 'md', ...aria }: SelectProps) {
  const ownId = useId()
  const triggerId = id ?? ownId
  const listId = `${ownId}-list`
  const [open, setOpen] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const typed = useRef({ text: '', at: 0 })
  // The saved value can arrive before its options do (edit forms while categories load).
  const selected = options.find((o) => o.value === value)

  const choose = (option: Option) => {
    if (option.disabled) return
    setOpen(false)
    if (option.value !== value) onValueChange(option.value)
  }

  const onListKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(list.current?.querySelectorAll<HTMLElement>(enabledOptions) ?? [])]
    const current = items.indexOf(document.activeElement as HTMLElement)
    const move = (index: number) => {
      e.preventDefault()
      items[Math.max(0, Math.min(items.length - 1, index))]?.focus()
    }
    if (e.key === 'ArrowDown') return move(current + 1)
    if (e.key === 'ArrowUp') return move(current - 1)
    if (e.key === 'Home') return move(0)
    if (e.key === 'End') return move(items.length - 1)
    if (e.key === 'Tab') return e.preventDefault()
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      items[current]?.click()
      return
    }
    // Type the first letters of a label to jump to it.
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return
    const fresh = e.timeStamp - typed.current.at > 700
    typed.current = { text: (fresh ? '' : typed.current.text) + e.key.toLowerCase(), at: e.timeStamp }
    items.find((item) => item.textContent?.toLowerCase().startsWith(typed.current.text))?.focus()
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen} modal>
      <Popover.Trigger
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        disabled={disabled}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          setOpen(true)
        }}
        className={cn(size === 'sm' ? compactClass : controlClass, 'flex items-center justify-between gap-2 text-left', !selected && 'text-muted')}
        {...aria}
      >
        <span className="min-w-0 truncate">{selected?.label ?? placeholder}</span>
        <ChevronDown aria-hidden className={cn('shrink-0 text-muted transition-transform duration-150', size === 'sm' ? 'size-4' : 'size-5', open && 'rotate-180')} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          ref={list}
          id={listId}
          role="listbox"
          aria-labelledby={triggerId}
          align="start"
          sideOffset={6}
          // Stay clear of the screen edges and the sticky header.
          collisionPadding={{ top: 72, right: 12, bottom: 12, left: 12 }}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            const target = list.current?.querySelector<HTMLElement>('[aria-selected="true"]') ?? list.current?.querySelector<HTMLElement>(enabledOptions)
            target?.focus({ preventScroll: true })
            // Scroll once the list has its place and height.
            requestAnimationFrame(() => target?.scrollIntoView?.({ block: 'nearest' }))
          }}
          onKeyDown={onListKeyDown}
          // 19rem cuts the eighth row in half, which shows there is more to scroll.
          className={cn(
            'menu-scroll z-[70] max-h-[min(19rem,var(--radix-popover-content-available-height))] overflow-y-auto overscroll-contain rounded-control border border-line bg-surface p-1.5 shadow-modal outline-none data-[state=open]:animate-[rise_110ms_ease-out]',
            // A small pill can be narrower than its labels, so its list grows to fit them.
            size === 'sm' ? 'min-w-[var(--radix-popover-trigger-width)]' : 'w-[var(--radix-popover-trigger-width)]',
          )}
        >
          {options.map((option) => (
            <div
              key={option.value}
              role="option"
              tabIndex={-1}
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              onClick={() => choose(option)}
              onMouseMove={(e) => !option.disabled && e.currentTarget.focus({ preventScroll: true })}
              className={cn(
                'flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-1.5 outline-none focus:bg-primary-50',
                size === 'sm' ? 'whitespace-nowrap text-[13px]' : 'text-sm',
                'aria-disabled:cursor-not-allowed aria-disabled:text-muted',
                option.value === value && 'font-medium',
              )}
            >
              {option.swatch && <span aria-hidden className="size-3.5 shrink-0 rounded-full" style={{ background: option.swatch }} />}
              <span className="min-w-0">{option.label}</span>
              {option.value === value && <Check className="ml-auto size-4 shrink-0 text-action-ink" aria-hidden />}
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
