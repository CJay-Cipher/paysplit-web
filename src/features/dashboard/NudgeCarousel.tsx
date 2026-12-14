import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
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

const ctaClass = '-mr-2 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[13px] font-medium text-primary-300 hover:bg-white/10 focus-visible:outline-white max-[359px]:-mr-1.5 max-[359px]:px-1.5'
const arrow = 'grid size-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-white'
/** Every card in the stack has the front card's box: the room on the right is for the edges fanned out behind it. */
const box = 'absolute inset-y-0 left-0 right-5 rounded-t-[1.25rem] ring-1 ring-inset max-[359px]:right-4'
const face = 'bg-gradient-to-b from-[#232f41] to-[#1b2432] ring-white/[0.16]'
const padding = 'px-4 pt-3.5 max-[359px]:px-3 sm:px-5 sm:pt-4'

/** What a card says. Only the front card is `live`: its copies behind and in flight cannot be used or read out. */
function SlideBody({ slide, live }: { slide: Slide; live?: boolean }) {
  const Icon = slide.icon
  const Title = live ? 'h2' : 'p'
  const cta = (
    <>
      {slide.cta} <ChevronRight className="size-4" aria-hidden />
    </>
  )
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-white/70">
          <Icon className="size-4" aria-hidden /> {slide.label}
        </p>
        {!live ? (
          <span className={ctaClass}>{cta}</span>
        ) : slide.to ? (
          <Link to={slide.to} className={ctaClass}>
            {cta}
          </Link>
        ) : (
          <button type="button" onClick={slide.onClick} className={ctaClass}>
            {cta}
          </button>
        )}
      </div>
      <Title className="text-[15px] font-semibold leading-snug text-white sm:text-base">{slide.title}</Title>
      <p className="text-[13px] leading-5 text-white/75">{slide.body}</p>
    </>
  )
}

/**
 * A short list of "what to do next", based on what the user has already set up, held as a stack of cards.
 * The front card can be pulled off by finger, pen or mouse; it never auto-rotates.
 */
export function NudgeCarousel(props: NudgeCarouselProps) {
  const slides = buildSlides(props)
  const [requested, setRequested] = useState(0)
  const index = Math.min(requested, slides.length - 1)
  const slide = slides[index]
  const several = slides.length > 1
  // The card on its way off the stack: what it said, where it was let go and which side it leaves by.
  const [thrown, setThrown] = useState<{ slide: Slide; from: number; way: -1 | 1; turn: number } | null>(null)
  const go = (next: number, way: -1 | 1, from = 0) => {
    const target = (next + slides.length) % slides.length
    if (target === index) return
    setThrown((last) => ({ slide, from, way, turn: (last?.turn ?? 0) + 1 }))
    setRequested(target)
  }

  const start = useRef<{ x: number; y: number } | null>(null)
  // a drag must not also press whatever it started on
  const dragged = useRef(false)
  const [drag, setDrag] = useState(0)
  // With one card there is nothing underneath, so it only gives a little and springs back.
  const offset = drag * (several ? 0.9 : 0.2)
  // How far the front card has been pulled, 0 to 1: the cards behind straighten up as it goes.
  const pull = several ? Math.min(Math.abs(drag) / 120, 1) : 0
  const peek = several && drag ? slides[(index + (drag < 0 ? 1 : -1) + slides.length) % slides.length] : null

  const moved = (e: PointerEvent) => ({ x: e.clientX - start.current!.x, y: e.clientY - start.current!.y })
  const release = () => {
    start.current = null
    setDrag(0)
  }
  const swipe = {
    onPointerDown: (e: PointerEvent) => {
      dragged.current = false
      // the main button only; a lone card leaves the mouse free to select its words
      if (e.button > 0 || (!several && e.pointerType === 'mouse')) return
      start.current = { x: e.clientX, y: e.clientY }
    },
    onPointerMove: (e: PointerEvent) => {
      if (!start.current) return
      if (e.pointerType === 'mouse' && e.buttons === 0) return release()
      const { x, y } = moved(e)
      const sideways = Math.abs(x) > Math.abs(y)
      if (sideways && Math.abs(x) > 6 && !dragged.current) {
        dragged.current = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      setDrag(dragged.current && sideways ? x : 0)
    },
    onPointerUp: (e: PointerEvent) => {
      if (!start.current) return
      const { x, y } = moved(e)
      release()
      if (!several || Math.abs(x) < 40 || Math.abs(x) < Math.abs(y)) return
      if (x < 0) go(index + 1, -1, x * 0.9)
      else go(index - 1, 1, x * 0.9)
    },
    onPointerCancel: release,
    onClickCapture: (e: MouseEvent) => {
      // a click from the keyboard has no detail, and is always let through
      if (!dragged.current || e.detail === 0) return
      e.preventDefault()
      e.stopPropagation()
    },
    onDragStart: (e: MouseEvent) => e.preventDefault(),
  }

  const behind = cn(box, 'origin-bottom-left', !drag && 'transition-[rotate,translate] duration-300 ease-out')

  return (
    // --tilt is the slant of the first card behind; wide cards need less of it to show the same edge
    <div className={cn('relative [--tilt:2.5deg] sm:[--tilt:1.3deg] lg:[--tilt:2.5deg]', several && 'pr-5 max-[359px]:pr-4')}>
      {/* only drawn when there is another card to pull to */}
      {several && (
        <>
          <div aria-hidden className={cn(behind, 'bg-[#182234] ring-white/[0.14]')} style={{ translate: `${12 - 6 * pull}px`, rotate: `calc(var(--tilt) * ${2 - pull})` }} />
          <div aria-hidden className={cn(behind, 'overflow-hidden bg-[#1f2a3f] ring-white/[0.18]')} style={{ translate: `${6 - 6 * pull}px`, rotate: `calc(var(--tilt) * ${1 - pull})` }}>
            {peek && (
              <div className={cn('flex flex-col gap-2', padding)} style={{ opacity: pull }}>
                <SlideBody slide={peek} />
              </div>
            )}
          </div>
        </>
      )}

      <section
        aria-roledescription="carousel"
        aria-label="Next steps"
        {...swipe}
        style={offset ? { transform: `translateX(${offset}px) rotate(${offset / 28}deg)` } : undefined}
        className={cn(
          'relative isolate z-10 flex origin-bottom touch-pan-y touch-pinch-zoom flex-col justify-between gap-3 lg:min-h-[196px]',
          padding,
          several && 'cursor-grab select-none active:cursor-grabbing',
          // springs back when let go too soon
          !drag && !thrown && 'transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.3)]',
          // a fixed height only when there are several messages, so the card does not jump between them
          several ? 'min-h-[176px] pb-2.5 sm:min-h-[156px]' : 'pb-4 sm:pb-5',
        )}
      >
        {/* the card's face: it comes forward out of the stack each time the message changes */}
        <div
          key={`face-${slide.id}`}
          aria-hidden
          className={cn('absolute inset-0 -z-10 origin-bottom-left animate-[deck-rise_280ms_ease-out_backwards] rounded-t-[1.25rem] shadow-[0_-8px_22px_-12px_rgb(0_0_0/0.8)] ring-1 ring-inset', face)}
        />
        <div key={slide.id} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}`} aria-live="polite" className="flex origin-bottom-left animate-[deck-rise_280ms_ease-out_backwards] flex-col gap-2">
          <SlideBody slide={slide} live />
        </div>

        {several && (
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => go(index - 1, 1)} aria-label="Previous step" className={arrow}>
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <div className="flex items-center gap-1">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(i, i > index ? -1 : 1)}
                  aria-label={`Show step ${i + 1}: ${s.title}`}
                  aria-current={i === index}
                  className="grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span className={cn('h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out', i === index ? 'w-5 bg-primary-400' : 'w-1.5 bg-white/35')} />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => go(index + 1, -1)} aria-label="Next step" className={arrow}>
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </section>

      {thrown && (
        <div
          key={thrown.turn}
          aria-hidden
          inert
          onAnimationEnd={() => setThrown(null)}
          style={{ '--from': `${thrown.from}px`, '--tip': `${thrown.from / 28}deg`, '--to': `${thrown.way * 105}%`, '--turn': `${thrown.way * 14}deg` } as CSSProperties}
          className={cn(box, face, padding, 'pointer-events-none z-20 flex origin-bottom animate-[deck-throw_340ms_cubic-bezier(0.3,0.6,0.4,1)_forwards] flex-col gap-2 shadow-[0_-8px_28px_-10px_rgb(0_0_0/0.85)]')}
        >
          <SlideBody slide={thrown.slide} />
        </div>
      )}
    </div>
  )
}
