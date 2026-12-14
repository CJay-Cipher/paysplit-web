import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { controlClass } from './Field'

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type'> {
  value: string
  onValueChange: (value: string) => void
}

/** Naira field: digits and one decimal point only, at most 2 decimals. The value stays a string until it is converted to kobo. */
export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput({ value, onValueChange, className, ...rest }, ref) {
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-muted sm:text-sm">
        ₦
      </span>
      <input
        ref={ref}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0.00"
        value={value}
        onChange={(e) => {
          const cleaned = e.target.value.replace(/[^\d.]/g, '')
          const [whole, ...rest] = cleaned.split('.')
          const next = rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole
          onValueChange(next)
        }}
        className={cn(controlClass, 'pl-9', className)}
        {...rest}
      />
    </div>
  )
})
