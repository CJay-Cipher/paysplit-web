import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'soft' | 'light' | 'onDark'
type Size = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  fullWidth?: boolean
}

const variants: Record<Variant, string> = {
  primary: 'bg-action text-white hover:bg-action-hover disabled:bg-primary-100 disabled:text-primary-700',
  soft: 'bg-primary-50 text-action-ink hover:bg-primary-100 disabled:opacity-60',
  outline: 'border border-line bg-surface text-ink hover:bg-gray-50 disabled:text-muted',
  ghost: 'text-action-ink hover:bg-primary-50 disabled:text-muted',
  danger: 'bg-danger-ink text-white hover:bg-[#a31f1f] disabled:opacity-60',
  /** On dark surfaces (the dashboard balance card): solid white, and a transparent outlined one */
  light: 'bg-white text-ink hover:bg-primary-50 disabled:opacity-60',
  onDark: 'border border-white/35 bg-transparent text-white hover:bg-white/10 disabled:opacity-60',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, fullWidth, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center rounded-control font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
})
