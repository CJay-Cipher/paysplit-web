import * as RadixSelect from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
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
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'aria-label'?: string
}

export function Select({ id, value, onValueChange, options, placeholder = 'Select…', disabled, ...aria }: SelectProps) {
  // The saved value can arrive before its options do (edit forms while categories load).
  const waiting = value !== '' && !options.some((o) => o.value === value)
  return (
    // Always controlled: '' shows the placeholder, so clearing a form value also clears what is on screen.
    // The hidden native <select> Radix adds inside forms can report '' on its own; no option has that value.
    <RadixSelect.Root value={value} onValueChange={(next) => next && onValueChange(next)} disabled={disabled}>
      <RadixSelect.Trigger
        id={id}
        className={cn(controlClass, 'flex items-center justify-between gap-2 text-left data-[placeholder]:text-muted', waiting && 'text-muted')}
        {...aria}
      >
        <span className="min-w-0 truncate">
          <RadixSelect.Value placeholder={placeholder}>{waiting ? placeholder : undefined}</RadixSelect.Value>
        </span>
        <RadixSelect.Icon>
          <ChevronDown className="size-5 text-muted" aria-hidden />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          // Stay clear of the screen edges and the sticky header.
          collisionPadding={{ top: 72, right: 12, bottom: 12, left: 12 }}
          // 19rem cuts the eighth row in half, which shows there is more to scroll.
          className="z-[60] max-h-[min(19rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-control border border-line bg-surface shadow-modal"
        >
          <RadixSelect.Viewport className="menu-scroll p-1.5">
            {options.map((option) => (
              <RadixSelect.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 text-[15px] outline-none data-[highlighted]:bg-primary-50 data-[disabled]:cursor-not-allowed data-[disabled]:text-muted data-[state=checked]:font-medium"
              >
                {option.swatch && <span aria-hidden className="size-3.5 rounded-full" style={{ background: option.swatch }} />}
                <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator className="ml-auto">
                  <Check className="size-4 text-action-ink" aria-hidden />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}
