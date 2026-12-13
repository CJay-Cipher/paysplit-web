import { Rocket } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { Onboarding } from '@/features/auth/schemas'

export function OnboardingBanner({ onboarding, onOpen }: { onboarding: Onboarding | null; onOpen: () => void }) {
  if (!onboarding || onboarding.progress.percent >= 100) return null
  return (
    <section aria-label="Account setup" className="flex flex-col gap-3 rounded-[1.25rem] border border-primary-150 bg-primary-50 p-3.5 sm:flex-row sm:gap-4 sm:py-4 sm:items-center sm:justify-between sm:px-6">
      <div className="flex items-start gap-3 sm:gap-3.5">
        <span className="grid size-9 shrink-0 sm:size-11 place-items-center rounded-full bg-surface text-action-ink shadow-card">
          <Rocket className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-[15px] font-semibold text-ink sm:text-base">Finish setting up your account</h2>
          <p className="mt-0.5 text-[13px] text-ink-soft sm:text-sm">You are {Math.round(onboarding.progress.percent)}% done. Verify your identity and set up your first split to start saving automatically.</p>
        </div>
      </div>
      <Button onClick={onOpen} className="w-full shrink-0 whitespace-nowrap max-sm:h-10 max-sm:text-[13px] sm:w-auto">
        Complete Onboarding
      </Button>
    </section>
  )
}
