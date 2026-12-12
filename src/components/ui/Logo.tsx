import { cn } from '@/lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8', className)}>
      <rect width="32" height="32" rx="9" fill="#33A7F5" />
      <path d="M9.5 22.5 22.5 9.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="11" cy="11" r="3.2" fill="#fff" />
      <circle cx="21" cy="21" r="3.2" fill="#fff" />
    </svg>
  )
}

export function Logo({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className={cn('text-lg font-semibold tracking-tight', dark ? 'text-white' : 'text-ink')}>Paysplit</span>
    </span>
  )
}
