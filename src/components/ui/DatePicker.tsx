import { useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { format } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { cn } from '@/lib/cn'
import { lagosToday, toApiDate } from '@/lib/format'
import { parseDay } from '@/lib/day'
import { Calendar } from './Calendar'
import { controlClass } from './Field'

interface DatePickerProps {
  /** 'yyyy-MM-dd', or '' for no date */
  value: string
  onChange: (value: string) => void
  /** Visible label of the field; it becomes the start of the button's accessible name */
  label: string
  placeholder?: string
  min?: string
  max?: string
  rangeFrom?: string
  rangeTo?: string
  size?: 'sm' | 'md'
  id?: string
  disabled?: boolean
  className?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/** Date field with our own calendar popover (instead of the browser's), values are 'yyyy-MM-dd'. */
export function DatePicker({ value, onChange, label, placeholder = 'Select date', min, max, rangeFrom, rangeTo, size = 'md', id, disabled, className, ...aria }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const day = parseDay(value)
  const text = day ? format(day, 'd MMM yyyy') : placeholder
  const pick = (next: string) => {
    onChange(next)
    setOpen(false)
  }
  const today = toApiDate(lagosToday())
  const todayAllowed = (!min || today >= min) && (!max || today <= max)

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        disabled={disabled}
        aria-label={`${label}, ${text}`}
        {...aria}
        className={cn(
          controlClass,
          'flex items-center gap-2.5 text-left',
          size === 'sm' && 'h-10 px-3 text-base sm:text-sm',
          !day && 'text-muted',
          className,
        )}
      >
        <CalendarDays className="size-[18px] shrink-0 text-muted" aria-hidden />
        <span className="truncate">{text}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          ref={content}
          role="dialog"
          aria-label={`Choose ${label.toLowerCase()} date`}
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            // Let the calendar put focus on the right day instead of the first button.
            e.preventDefault()
            content.current?.querySelector<HTMLButtonElement>('[role="gridcell"][tabindex="0"]')?.focus()
          }}
          className="z-[70] w-[min(21rem,calc(100vw-1.5rem))] rounded-[1.25rem] border border-line bg-surface p-3 shadow-modal outline-none data-[state=open]:animate-[rise_110ms_ease-out]"
        >
          <Calendar value={value} onSelect={pick} min={min} max={max} rangeFrom={rangeFrom} rangeTo={rangeTo} />
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
            <button
              type="button"
              onClick={() => pick('')}
              disabled={!value}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => pick(today)}
              disabled={!todayAllowed}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-action-ink transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent"
            >
              Today
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
