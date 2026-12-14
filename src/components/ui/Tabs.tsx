import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'
import * as RadixTabs from '@radix-ui/react-tabs'
import { cn } from '@/lib/cn'

export interface TabItem<T extends string = string> {
  value: T
  label: ReactNode
}

interface SegmentedProps<T extends string> {
  value: T
  onValueChange: (value: T) => void
  items: TabItem<T>[]
  label: string
  size?: 'sm' | 'md'
  /** Full width on phones, with the tabs sharing it equally. */
  fill?: boolean
  className?: string
}

/**
 * Pill-style tab switcher used for filters and views (All / Active / Paused ...).
 * A single white pill slides under the selected tab. Keyboard: arrow keys.
 * The pill is positioned straight on the DOM (no React state) so switching never re-renders for it.
 */
export function Segmented<T extends string>({ value, onValueChange, items, label, size = 'md', fill, className }: SegmentedProps<T>) {
  const listRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const placed = useRef(false)

  const place = useCallback(() => {
    const list = listRef.current
    const pill = pillRef.current
    const active = list?.querySelector<HTMLElement>('[data-state="active"]')
    if (!list || !pill || !active) return
    pill.style.width = `${active.offsetWidth}px`
    pill.style.transform = `translateX(${active.offsetLeft}px)`
    pill.style.opacity = '1'
    // Too many tabs for a narrow phone: the chosen one is brought into the row's view.
    if (active.offsetLeft < list.scrollLeft) list.scrollLeft = active.offsetLeft - 4
    else if (active.offsetLeft + active.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = active.offsetLeft + active.offsetWidth - list.clientWidth + 4
    if (!placed.current) {
      // The first placement is instant; every later one slides.
      placed.current = true
      requestAnimationFrame(() => {
        pill.style.transitionDuration = ''
      })
    }
  }, [])

  useLayoutEffect(() => {
    place()
  }, [place, value, items, size])

  // Keep the pill under the tab when the list or a label changes size (rotation, fonts loading, a resized window).
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(place)
    observer.observe(list)
    list.querySelectorAll('[role="tab"]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [place, items, size])

  return (
    <RadixTabs.Root value={value} onValueChange={(v) => onValueChange(v as T)} className={fill ? 'w-full sm:w-auto' : undefined}>
      <RadixTabs.List
        ref={listRef}
        aria-label={label}
        className={cn('relative max-w-full', fill ? 'flex w-full sm:inline-flex sm:w-auto' : 'inline-flex', 'items-center gap-0.5 overflow-x-auto rounded-full bg-gray-50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}
      >
        <span
          ref={pillRef}
          aria-hidden
          style={{ opacity: 0, transitionDuration: '0ms' }}
          className="pointer-events-none absolute bottom-1 left-0 top-1 rounded-full bg-surface shadow-sm transition-[transform,width] duration-200 ease-[cubic-bezier(0.3,0.7,0.2,1)]"
        />
        {items.map((item) => (
          <RadixTabs.Trigger
            key={item.value}
            value={item.value}
            // These tabs are filters, there is no panel to point to (a dangling aria-controls is invalid ARIA)
            aria-controls={undefined}
            className={cn(
              'relative z-10 shrink-0 whitespace-nowrap rounded-full font-medium text-muted transition-colors hover:text-ink',
              'data-[state=active]:text-ink',
              fill && 'flex-1 sm:flex-none',
              size === 'sm' ? 'h-8 px-3 text-[13px] sm:px-3.5' : 'h-10 px-3 text-sm sm:px-4',
            )}
          >
            {item.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
    </RadixTabs.Root>
  )
}
