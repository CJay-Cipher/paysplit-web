import { cloneElement, forwardRef, useId, useState, type InputHTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface ControlProps {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

interface FieldProps {
  label: string
  error?: string
  hint?: ReactNode
  required?: boolean
  optionalLabel?: boolean
  className?: string
  /**
   * The control. Either an element (it receives id / aria props automatically) or a function
   * that gets those props, for controls wrapped in something else (e.g. react-hook-form's Controller).
   */
  children: ReactElement<Partial<ControlProps>> | ((props: ControlProps) => ReactElement)
}

/** Label + control + hint/error, wired up with the right ARIA attributes. */
export function Field({ label, error, hint, required, optionalLabel, className, children }: FieldProps) {
  const id = useId()
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink-soft">
        {label}
        {required && <span aria-hidden className="ml-0.5 text-danger-ink">*</span>}
        {optionalLabel && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      {typeof children === 'function'
        ? children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })
        : cloneElement(children, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={`${id}-hint`} className="-mt-0.5 text-xs leading-4 text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[13px] leading-5 text-danger-ink">
          {error}
        </p>
      )}
    </div>
  )
}

/** The pill used for filters on a card, beside a Segmented. */
export const compactClass =
  'h-10 w-full rounded-full border border-line bg-surface pl-3.5 pr-3 text-[13px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-150 hover:border-gray-300 ' +
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-700 disabled:bg-gray-50 disabled:text-muted'

// Typed text stays 16px on phones, as anything smaller makes iOS zoom in on tap; the placeholder
// and every larger screen match the 14px label.
export const controlClass =
  'h-11 sm:h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink outline-none max-sm:placeholder:text-sm sm:text-sm transition-[border-color,box-shadow] duration-150 focus:shadow-[0_0_0_4px_rgb(10_122_197/0.12)] ' +
  'hover:border-gray-300 focus:border-primary-600 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-700 ' +
  'aria-[invalid=true]:border-danger-ink disabled:bg-gray-50 disabled:text-muted'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return <input ref={ref} className={cn(controlClass, className)} {...rest} />
})

export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function PasswordInput(
  { className, ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input ref={ref} type={visible ? 'text' : 'password'} className={cn(controlClass, 'pr-12', className)} {...rest} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink"
      >
        {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </div>
  )
})
