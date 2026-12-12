import { useState } from 'react'
import { ArrowRight, Bell, ChevronLeft, ChevronRight, Landmark, PiggyBank, Scissors, ShieldCheck, Sparkles, UserPlus, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { Onboarding } from '@/features/auth/schemas'

interface Slide {
  id: string
  icon: LucideIcon
  title: string
  body: string
  cta: string
  to?: string
  onClick?: () => void
}

interface NudgeCarouselProps {
  onboarding: Onboarding | null
  unread: number
  onOpenWizard: () => void
}

function buildSlides({ onboarding, unread, onOpenWizard }: NudgeCarouselProps): Slide[] {
  const slides: Slide[] = []
  const list = onboarding?.setupChecklist
  if (onboarding && !onboarding.progress.kycCompleted) {
    slides.push({ id: 'kyc', icon: ShieldCheck, title: 'Verify your identity', body: 'It takes about two minutes and opens your salary account.', cta: 'Complete KYC', to: '/kyc' })
  }
  if (list && !list.salaryDateSet) {
    slides.push({ id: 'income', icon: Landmark, title: 'Tell us about your salary', body: 'Your pay amount and payday let us check every rule against what you earn.', cta: 'Add salary details', onClick: onOpenWizard })
  }
  if (list && !list.hasWallet) {
    slides.push({ id: 'wallet', icon: PiggyBank, title: 'Create your first wallet', body: 'Wallets are pots like rent, savings or travel that fill up on payday.', cta: 'Open setup', onClick: onOpenWizard })
  }
  if (list && !list.hasBeneficiary) {
    slides.push({ id: 'recipient', icon: UserPlus, title: 'Add someone to pay', body: 'Send part of your salary straight to a landlord, family or your other bank account.', cta: 'Open setup', onClick: onOpenWizard })
  }
  if (list && !list.hasSplitRule) {
    slides.push({ id: 'rule', icon: Scissors, title: 'Write your first split rule', body: 'Choose how much goes where, as a fixed amount or a percentage.', cta: 'Create a rule', to: '/split-rules?new=wallet' })
  }
  if (unread > 0) {
    slides.push({ id: 'unread', icon: Bell, title: `You have ${unread} unread ${unread === 1 ? 'notification' : 'notifications'}`, body: 'Salary credits, completed splits and account updates land here.', cta: 'View notifications', to: '/notifications' })
  }
  if (slides.length === 0) {
    slides.push({ id: 'ready', icon: Sparkles, title: "You're all set", body: 'Your next salary will be split automatically. You can also run a split any time from the balance card.', cta: 'Review split rules', to: '/split-rules' })
  }
  return slides
}

/** A short list of "what to do next", based on what the user has already set up. Never auto-rotates. */
export function NudgeCarousel(props: NudgeCarouselProps) {
  const slides = buildSlides(props)
  const [requested, setRequested] = useState(0)
  // Which way the last move went, so the new slide enters from that side.
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const index = Math.min(requested, slides.length - 1)
  const slide = slides[index]
  const Icon = slide.icon
  const go = (next: number, dir: 'next' | 'prev') => {
    setDirection(dir)
    setRequested((next + slides.length) % slides.length)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Next steps"
      className="flex h-full flex-col justify-between gap-5 overflow-hidden rounded-[1.5rem] border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-primary-100/70 p-5 shadow-card sm:rounded-card sm:p-6"
    >
      <div
        key={slide.id}
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${slides.length}`}
        aria-live="polite"
        className={cn('flex flex-col gap-3', direction === 'next' ? 'animate-[nudge-next_320ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]' : 'animate-[nudge-prev_320ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]')}
      >
        <span className="grid size-11 place-items-center rounded-full bg-surface text-action-ink shadow-card">
          <Icon className="size-5" aria-hidden />
        </span>
        <h2 className="text-lg font-semibold leading-snug text-ink">{slide.title}</h2>
        <p className="text-sm leading-5 text-ink-soft">{slide.body}</p>
        {slide.to ? (
          <Link to={slide.to} className="inline-flex w-fit items-center gap-1.5 rounded-control bg-action px-4 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_8px_16px_-8px_rgb(10_122_197/0.6)] transition-[background-color,transform] hover:bg-action-hover active:scale-[0.98]">
            {slide.cta} <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : (
          <Button onClick={slide.onClick} className="w-fit">
            {slide.cta} <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
      </div>

      {slides.length > 1 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i, i >= index ? 'next' : 'prev')}
                aria-label={`Show step ${i + 1}: ${s.title}`}
                aria-current={i === index}
                className="grid size-6 place-items-center rounded-full focus-visible:outline-2"
              >
                <span className={cn('h-2 rounded-full transition-[width,background-color] duration-300 ease-out', i === index ? 'w-5 bg-action' : 'w-2 bg-primary-300')} />
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={() => go(index - 1, 'prev')} aria-label="Previous step" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-surface">
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button type="button" onClick={() => go(index + 1, 'next')} aria-label="Next step" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-surface">
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
