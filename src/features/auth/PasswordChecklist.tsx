import { Check, Circle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { passwordRules } from './password'

/** Live checklist so people see exactly which password rule is still unmet. */
export function PasswordChecklist({ value }: { value: string }) {
  return (
    <ul aria-label="Password requirements" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
      {passwordRules.map((rule) => {
        const ok = rule.test(value)
        return (
          <li key={rule.id} className={cn('flex items-center gap-2 text-[13px]', ok ? 'text-success-ink' : 'text-muted')}>
            {ok ? <Check className="size-4" aria-hidden /> : <Circle className="size-3 opacity-60" aria-hidden />}
            <span>
              {rule.label}
              <span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
