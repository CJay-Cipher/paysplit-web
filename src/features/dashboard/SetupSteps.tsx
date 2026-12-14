import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SetupStep {
  icon: LucideIcon
  title: string
  body: string
  done?: boolean
}

/** The setup steps as one quiet list: things to read, so nothing here looks pressable. */
export function SetupSteps({ steps }: { steps: SetupStep[] }) {
  return (
    <ol className="divide-y divide-line rounded-2xl bg-panel px-4">
      {steps.map(({ icon: Icon, title, body, done }) => (
        <li key={title} className="flex items-center gap-3 py-3">
          <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full', done ? 'bg-success-ink text-white' : 'bg-primary-100 text-action-ink')}>
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-5 text-ink">
              {title}
              {done && <span className="sr-only"> (done)</span>}
            </p>
            <p className="text-[13px] leading-5 text-muted">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
