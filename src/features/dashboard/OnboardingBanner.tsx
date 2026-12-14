import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { Onboarding } from '@/features/auth/schemas'
import { ProgressRing } from './ProgressRing'

export function OnboardingBanner({ onboarding, onOpen }: { onboarding: Onboarding | null; onOpen: () => void }) {
  if (!onboarding || onboarding.progress.percent >= 100) return null
  const { progress } = onboarding
  return (
    <section
      aria-label="Account setup"
      className="flex flex-col gap-3 rounded-[1.25rem] border border-primary-100 bg-gradient-to-r from-primary-50 to-surface p-3.5 shadow-[0_14px_32px_-24px_rgb(16_40_80/0.5)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <ProgressRing percent={progress.percent} size={56} label="Account setup progress" />
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink sm:text-base">Finish your setup</h2>
          <p className="mt-0.5 text-[13px] text-muted sm:text-sm">{progress.kycCompleted ? 'Next: set up your first split.' : 'Next: verify your identity.'}</p>
        </div>
      </div>
      <Button onClick={onOpen} className="w-full shrink-0 whitespace-nowrap sm:w-auto">
        Complete Onboarding <ArrowRight className="size-4" aria-hidden />
      </Button>
    </section>
  )
}
