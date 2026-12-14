import { useRef, useState, type PointerEvent } from 'react'
import { Bell, ChevronLeft, ChevronRight, Landmark, PiggyBank, Scissors, ShieldCheck, Sparkles, UserPlus, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import type { Onboarding } from '@/features/auth/schemas'

interface Slide {
  id: string
  /** The small line above the title, e.g. "Notification". */
  label: string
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
    slides.push({ id: 'kyc', label: 'Next step', icon: ShieldCheck, title: 'Verify your identity', body: 'It takes about two minutes and opens your salary account.', cta: 'Complete KYC', to: '/kyc' })
  }
  if (list && !list.salaryDateSet) {
    slides.push({ id: 'income', label: 'Next step', icon: Landmark, title: 'Tell us about your salary', body: 'Your pay amount and payday let us check every rule against what you earn.', cta: 'Add salary details', onClick: onOpenWizard })
  }
  if (list && !list.hasWallet) {
    slides.push({ id: 'wallet', label: 'Next step', icon: PiggyBank, title: 'Create your first wallet', body: 'Wallets are pots like rent, savings or travel that fill up on payday.', cta: 'Open setup', onClick: onOpenWizard })
  }
  if (list && !list.hasBeneficiary) {
    slides.push({ id: 'recipient', label: 'Next step', icon: UserPlus, title: 'Add someone to pay', body: 'Send part of your salary straight to a landlord, family or your other bank account.', cta: 'Open setup', onClick: onOpenWizard })
  }
  if (list && !list.hasSplitRule) {
    slides.push({ id: 'rule', label: 'Next step', icon: Scissors, title: 'Write your first split rule', body: 'Choose how much goes where, as a fixed amount or a percentage.', cta: 'Create a rule', to: '/split-rules?new=wallet' })
  }
  if (unread > 0) {
    slides.push({ id: 'unread', label: 'Notification', icon: Bell, title: `You have ${unread} unread ${unread === 1 ? 'notification' : 'notifications'}`, body: 'Salary credits, completed splits and account updates land here.', cta: 'View notifications', to: '/notifications' })
  }
  if (slides.length === 0) {
    slides.push({ id: 'ready', label: 'Setup complete', icon: Sparkles, title: "You're all set", body: 'Your next salary will be split automatically. You can also run a split any time from your balance below.', cta: 'Review split rules', to: '/split-rules' })
  }
  return slides
}

/** A short list of "what to do next", based on what the user has already set up. Swipes on touch; never auto-rotates. */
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

  // Swiping, for fingers and pens: a mouse drag is left alone so the words can still be selected.
  const start = useRef<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState(0)
  const moved = (e: PointerEvent) => ({ x: e.clientX - start.current!.x, y: e.clientY - start.current!.y })
  const release = () => {
    start.current = null
    setDrag(0)
  }
  const swipe = slides.length > 1 && {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') start.current = { x: e.clientX, y: e.clientY }
    },
    onPointerMove: (e: PointerEvent) => {
      if (!start.current) return
      const { x, y } = moved(e)
      setDrag(Math.abs(x) > Math.abs(y) ? x : 0)
    },
    onPointerUp: (e: PointerEvent) => {
      if (!start.current) return
      const { x, y } = moved(e)
      release()
      if (Math.abs(x) < 40 || Math.abs(x) < Math.abs(y)) return
      if (x < 0) go(index + 1, 'next')
      else go(index - 1, 'prev')
    },
    onPointerCancel: release,
  }

  const ctaClass = '-mr-2 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[13px] font-medium text-primary-300 hover:bg-white/10 focus-visible:outline-white'
  const arrow = 'grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-white'

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Next steps"
      {...swipe}
      className={cn(
        'flex touch-pan-y touch-pinch-zoom flex-col justify-between gap-3 overflow-hidden rounded-t-[1.25rem] bg-white/[0.07] px-4 pt-3.5 ring-1 ring-inset ring-white/10 backdrop-blur-md sm:px-5 sm:pt-4 lg:min-h-[196px]',
        // a fixed height only when there are several messages, so the card does not jump between them
        slides.length > 1 ? 'min-h-[176px] pb-2.5 sm:min-h-[156px]' : 'pb-4 sm:pb-5',
      )}
    >
      <div
        key={slide.id}
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${slides.length}`}
        aria-live="polite"
        // follows the finger a little, so the swipe is felt before it lands
        style={drag ? { transform: `translateX(${drag / 2}px)` } : undefined}
        className={cn('flex flex-col gap-2', !drag && 'transition-transform duration-150', direction === 'next' ? 'animate-[nudge-next_200ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]' : 'animate-[nudge-prev_200ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]')}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs font-medium text-white/70">
            <Icon className="size-4" aria-hidden /> {slide.label}
          </p>
          {slide.to ? (
            <Link to={slide.to} className={ctaClass}>
              {slide.cta} <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : (
            <button type="button" onClick={slide.onClick} className={ctaClass}>
              {slide.cta} <ChevronRight className="size-4" aria-hidden />
            </button>
          )}
        </div>
        <h2 className="text-[15px] font-semibold leading-snug text-white sm:text-base">{slide.title}</h2>
        <p className="text-[13px] leading-5 text-white/75">{slide.body}</p>
      </div>

      {slides.length > 1 && (
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => go(index - 1, 'prev')} aria-label="Previous step" className={arrow}>
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <div className="flex items-center gap-1">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i, i >= index ? 'next' : 'prev')}
                aria-label={`Show step ${i + 1}: ${s.title}`}
                aria-current={i === index}
                className="grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
              >
                <span className={cn('h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out', i === index ? 'w-5 bg-primary-400' : 'w-1.5 bg-white/35')} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => go(index + 1, 'next')} aria-label="Next step" className={arrow}>
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </section>
  )
}
