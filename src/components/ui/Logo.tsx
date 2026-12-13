import { cn } from '@/lib/cn'

/** The Paysplit mark from the Figma: a rounded octagon cut by a diagonal band (public/logo.svg). */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/logo.svg" alt="" width={24} height={24} className={cn('size-6', className)} />
}

export function Logo({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 sm:gap-2', className)}>
      <LogoMark className="size-5 sm:size-6" />
      <span className={cn('text-[15px] font-semibold tracking-tight sm:text-base', dark ? 'text-white' : 'text-ink')}>Paysplit</span>
    </span>
  )
}
