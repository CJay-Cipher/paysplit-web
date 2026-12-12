import * as RadixTabs from '@radix-ui/react-tabs'
import { cn } from '@/lib/cn'

export interface TabItem<T extends string = string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  value: T
  onValueChange: (value: T) => void
  items: TabItem<T>[]
  label: string
  size?: 'sm' | 'md'
  className?: string
}

/** Pill-style tab switcher used for filters (All / Active / Paused ...). Keyboard: arrow keys. */
export function Segmented<T extends string>({ value, onValueChange, items, label, size = 'md', className }: SegmentedProps<T>) {
  return (
    <RadixTabs.Root value={value} onValueChange={(v) => onValueChange(v as T)}>
      <RadixTabs.List
        aria-label={label}
        className={cn('inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-gray-50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}
      >
        {items.map((item) => (
          <RadixTabs.Trigger
            key={item.value}
            value={item.value}
            // These tabs are filters, there is no panel to point to (a dangling aria-controls is invalid ARIA)
            aria-controls={undefined}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-full font-medium text-muted transition-colors hover:text-ink',
              'data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-sm',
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
