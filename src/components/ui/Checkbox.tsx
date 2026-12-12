import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
}

/** Styled checkbox. It is still a real input underneath, so keyboard, forms and screen readers work as usual. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, className, ...rest }, ref) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink-soft has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60', className)}>
      <span className="relative grid size-5 shrink-0 place-items-center">
        <input
          ref={ref}
          type="checkbox"
          className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-md border-[1.5px] border-gray-600 bg-surface transition-colors checked:border-action checked:bg-action hover:border-gray-800 checked:hover:border-action-hover checked:hover:bg-action-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 disabled:cursor-not-allowed"
          {...rest}
        />
        <Check className="pointer-events-none relative size-3.5 scale-50 text-white opacity-0 transition-[opacity,transform] duration-150 peer-checked:scale-100 peer-checked:opacity-100" strokeWidth={3.5} aria-hidden />
      </span>
      {label}
    </label>
  )
})
