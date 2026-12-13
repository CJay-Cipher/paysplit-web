import { useId } from 'react'
import { cn } from '@/lib/cn'

/**
 * The Paysplit mark from the Figma ("forbidden" icon, bold): a rounded octagon cut by a diagonal band,
 * with a short rounded stub of the band showing on each side. Drawn in a 30 x 30 grid, cropped to the glyph.
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="2 2 26 26" aria-hidden className={cn('size-8', className)}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="30" height="30">
          <rect width="30" height="30" fill="#fff" />
          <path d="M-5 35 35 -5" stroke="#000" strokeWidth="1.8" />
        </mask>
      </defs>
      <polygon
        mask={`url(#${id})`}
        points="9.98,5.10 20.02,5.10 24.90,9.98 24.90,20.02 20.02,24.90 9.98,24.90 5.10,20.02 5.10,9.98"
        fill="#33A7F5"
        stroke="#33A7F5"
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
      <path d="M3.8 26.2 6.2 23.8M23.8 6.2 26.2 3.8" stroke="#33A7F5" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function Logo({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className="size-6 sm:size-7" />
      <span className={cn('text-base font-semibold tracking-tight sm:text-[17px]', dark ? 'text-white' : 'text-ink')}>Paysplit</span>
    </span>
  )
}
