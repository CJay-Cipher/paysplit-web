import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SetupStep {
  title: string
  body: string
  done?: boolean
}

/** The setup steps as one quiet list: things to read, so nothing here looks pressable. */
export function SetupSteps({ steps }: { steps: SetupStep[] }) {
  return (
    <ol className="divide-y divide-line rounded-2xl bg-panel px-4">
      {steps.map(({ title, body, done }, i) => (
        <li key={title} className="flex items-center gap-3 py-3">
          <span aria-hidden className={cn('grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold', done ? 'bg-success-tint text-success-ink' : 'bg-primary-100 text-action-ink')}>
            {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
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
