import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { controlClass } from './Field'

interface PercentInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type'> {
  value: string
  onValueChange: (value: string) => void
}

/** Percent field: digits and one decimal point, at most 2 decimals, never above 100. */
export const PercentInput = forwardRef<HTMLInputElement, PercentInputProps>(function PercentInput({ value, onValueChange, className, ...rest }, ref) {
  return (
    <div className="relative">
      <input
        ref={ref}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => {
          const cleaned = e.target.value.replace(/[^\d.]/g, '')
          const [whole, ...rest] = cleaned.split('.')
          const next = rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole
          if (next === '' || Number(next) <= 100) onValueChange(next)
        }}
        className={cn(controlClass, 'pr-10', className)}
        {...rest}
      />
      <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base text-muted sm:text-sm">
        %
      </span>
    </div>
  )
})
