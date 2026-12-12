import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, addMonths, addYears, eachDayOfInterval, endOfMonth, endOfWeek, format, isAfter, isBefore, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { lagosToday, toApiDate } from '@/lib/format'
import { parseDay } from '@/lib/day'

const WEEK_STARTS_ON_MONDAY = { weekStartsOn: 1 } as const
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

interface CalendarProps {
  /** Selected day, 'yyyy-MM-dd' or '' */
  value: string
  onSelect: (value: string) => void
  /** Earliest and latest selectable day, 'yyyy-MM-dd' */
  min?: string
  max?: string
  /** Optional range to shade (used by the From and To pickers) */
  rangeFrom?: string
  rangeTo?: string
  className?: string
}

/**
 * Month calendar. Keyboard: arrows move by day or week, Home/End jump to the start or end of the week,
 * Page Up/Down change month (with Shift: year), Enter or Space picks the focused day.
 */
export function Calendar({ value, onSelect, min, max, rangeFrom, rangeTo, className }: CalendarProps) {
  const today = lagosToday()
  const selected = parseDay(value)
  const minDay = parseDay(min)
  const maxDay = parseDay(max)
  const [focused, setFocused] = useState<Date>(selected ?? today)
  const [shouldFocus, setShouldFocus] = useState(false)
  const grid = useRef<HTMLDivElement>(null)

  // After a keyboard move, send real focus to the new day once it has rendered.
  useEffect(() => {
    if (!shouldFocus) return
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${toApiDate(focused)}"]`)?.focus()
  }, [focused, shouldFocus])

  const month = startOfMonth(focused)
  const days = eachDayOfInterval({ start: startOfWeek(month, WEEK_STARTS_ON_MONDAY), end: endOfWeek(endOfMonth(month), WEEK_STARTS_ON_MONDAY) })
  const weeks = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7))
  const from = parseDay(rangeFrom)
  const to = parseDay(rangeTo)

  const disabled = (d: Date) => Boolean((minDay && isBefore(d, minDay) && !isSameDay(d, minDay)) || (maxDay && isAfter(d, maxDay) && !isSameDay(d, maxDay)))
  const move = (next: Date, focus = true) => {
    setFocused(next)
    if (focus) setShouldFocus(true)
  }
  const shiftMonth = (by: number) => move(addMonths(focused, by), false)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, Date> = {
      ArrowLeft: addDays(focused, -1),
      ArrowRight: addDays(focused, 1),
      ArrowUp: addDays(focused, -7),
      ArrowDown: addDays(focused, 7),
      Home: startOfWeek(focused, WEEK_STARTS_ON_MONDAY),
      End: endOfWeek(focused, WEEK_STARTS_ON_MONDAY),
      PageUp: e.shiftKey ? addYears(focused, -1) : addMonths(focused, -1),
      PageDown: e.shiftKey ? addYears(focused, 1) : addMonths(focused, 1),
    }
    const next = step[e.key]
    if (!next) return
    e.preventDefault()
    move(next)
  }

  const nav = 'grid size-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-gray-50 hover:text-ink'

  return (
    <div className={cn('w-full select-none', className)}>
      <div className="mb-2 flex items-center justify-between gap-1">
        <div className="flex">
          <button type="button" className={nav} aria-label="Previous year" onClick={() => move(addYears(focused, -1), false)}>
            <ChevronsLeft className="size-4" aria-hidden />
          </button>
          <button type="button" className={nav} aria-label="Previous month" onClick={() => shiftMonth(-1)}>
            <ChevronLeft className="size-4" aria-hidden />
          </button>
        </div>
        <p className="font-display text-[15px] font-bold text-ink" aria-live="polite">
          {format(month, 'MMMM yyyy')}
        </p>
        <div className="flex">
          <button type="button" className={nav} aria-label="Next month" onClick={() => shiftMonth(1)}>
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <button type="button" className={nav} aria-label="Next year" onClick={() => move(addYears(focused, 1), false)}>
            <ChevronsRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div ref={grid} role="grid" aria-label={format(month, 'MMMM yyyy')} onKeyDown={onKeyDown}>
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((d) => (
            <span key={d} role="columnheader" className="grid h-8 place-items-center text-xs font-medium text-muted">
              {d}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={toApiDate(week[0])} role="row" className="grid grid-cols-7">
            {week.map((d) => {
              const isSelected = selected !== null && isSameDay(d, selected)
              const isToday = isSameDay(d, today)
              const inRange = from && to && isAfter(d, from) && isBefore(d, to)
              const isOff = disabled(d)
              const outside = !isSameMonth(d, month)
              return (
                <div key={d.getTime()} className={cn('grid place-items-center', inRange && 'bg-primary-50')}>
                  <button
                    type="button"
                    role="gridcell"
                    data-day={toApiDate(d)}
                    aria-label={format(d, 'EEEE d MMMM yyyy')}
                    aria-selected={isSelected}
                    aria-disabled={isOff || undefined}
                    aria-current={isToday ? 'date' : undefined}
                    tabIndex={isSameDay(d, focused) ? 0 : -1}
                    onClick={() => !isOff && onSelect(toApiDate(d))}
                    onFocus={() => setFocused(d)}
                    className={cn(
                      'grid size-10 place-items-center rounded-full text-sm transition-colors',
                      isSelected
                        ? 'bg-action font-semibold text-white shadow-[0_6px_12px_-6px_rgb(10_122_197/0.7)]'
                        : isOff
                          ? 'cursor-not-allowed text-gray-400'
                          : outside
                            ? 'text-muted hover:bg-gray-50'
                            : 'text-ink hover:bg-primary-50',
                      isToday && !isSelected && 'font-semibold text-action-ink ring-1 ring-inset ring-primary-300',
                    )}
                  >
                    {d.getDate()}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
