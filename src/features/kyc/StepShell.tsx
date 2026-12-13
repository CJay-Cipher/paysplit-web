import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** Heading and body of one verification step. */
export function StepShell({ icon: Icon, title, subtitle, children }: { icon: LucideIcon; title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-4 sm:gap-5">
      <div className="flex items-center gap-3.5">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary-50 to-primary-150 text-action ring-1 ring-inset ring-primary-200 max-sm:hidden">
          <Icon className="size-6" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight text-ink sm:text-[22px]">{title}</h2>
          <p className="mt-0.5 text-[13px] leading-5 text-muted sm:text-sm">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  )
}
