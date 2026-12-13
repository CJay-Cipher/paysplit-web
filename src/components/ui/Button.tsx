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
  primary:
    'bg-action text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(10_122_197/0.3),0_8px_16px_-8px_rgb(10_122_197/0.6)] hover:bg-action-hover hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(10_122_197/0.3),0_10px_20px_-8px_rgb(10_122_197/0.7)] disabled:bg-primary-100 disabled:text-primary-700 disabled:shadow-none',
  soft: 'bg-primary-50 text-action-ink hover:bg-primary-100 disabled:opacity-60',
  outline: 'border border-line bg-surface text-ink shadow-[0_1px_2px_rgb(16_24_40/0.05)] hover:border-gray-200 hover:bg-gray-50 disabled:text-muted disabled:shadow-none',
  ghost: 'text-action-ink hover:bg-primary-50 disabled:text-muted',
  danger: 'bg-danger-ink text-white hover:bg-[#a31f1f] disabled:opacity-60',
  /** On dark surfaces (the dashboard balance card): solid white, and a transparent outlined one */
  light: 'bg-white text-ink shadow-[0_6px_16px_-6px_rgb(0_0_0/0.5)] hover:bg-primary-50 disabled:opacity-60',
  onDark: 'border border-white/30 bg-white/5 text-white backdrop-blur-sm hover:bg-white/15 disabled:opacity-60',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-[13px] gap-2 sm:h-11 sm:px-5 sm:text-sm',
  lg: 'h-11 px-5 text-sm gap-2 sm:h-12 sm:px-6 sm:text-base',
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
        'inline-flex select-none items-center justify-center rounded-control font-medium transition-[background-color,box-shadow,transform,border-color] duration-150 active:scale-[0.98] disabled:active:scale-100',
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
