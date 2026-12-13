import { useRef, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'

interface AuthDialogProps {
  open: boolean
  /** Called on Escape. Without it the dialog can only be left through its own buttons. */
  onClose?: () => void
  /** A wider card, for the welcome screen. */
  wide?: boolean
  /** Off when the page arrives with the dim already in place, so it does not flash. */
  fadeIn?: boolean
  children: ReactNode
}

/** The sign-in card's place: centred over the dimmed landing page, as in the design. */
export function AuthDialog({ open, onClose, wide = false, fadeIn = true, children }: AuthDialogProps) {
  // There is no Dialog.Trigger (a route opens this), so remember what to hand focus back to.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose?.()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#03060b]/70 backdrop-blur-sm',
            'data-[state=closed]:animate-[fade-out_110ms_ease-in_forwards]',
            fadeIn && 'data-[state=open]:animate-[fade_140ms_ease-out]',
          )}
        >
          <div className="grid min-h-full place-items-center px-5 py-6 sm:px-8 sm:py-10">
            <Dialog.Content
              aria-describedby={undefined}
              // Keeps the on-screen keyboard shut until the person taps a field.
              onOpenAutoFocus={(event) => {
                event.preventDefault()
                opener.current = document.activeElement as HTMLElement | null
                ;(event.currentTarget as HTMLElement).focus()
              }}
              onCloseAutoFocus={(event) => {
                event.preventDefault()
                if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
              }}
              onEscapeKeyDown={(event) => !onClose && event.preventDefault()}
              // A stray click beside the card must not throw away a half-filled form.
              onInteractOutside={(event) => event.preventDefault()}
              className={cn('w-full outline-none data-[state=closed]:animate-[sink_110ms_ease-in_forwards]', wide ? 'max-w-[600px]' : 'max-w-[460px]')}
            >
              {children}
            </Dialog.Content>
          </div>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface AuthCardProps {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Replaces the logo mark above the title, e.g. with a success tick. */
  mark?: ReactNode
  /** Where this screen sits in a multi-step flow, counted from 1. */
  step?: { current: number; total: number }
  /** Shows a close button that leads here. */
  closeTo?: string
}

export function AuthCard({ title, subtitle, children, footer, mark, step, closeTo }: AuthCardProps) {
  return (
    <div className="auth-card relative overflow-hidden rounded-[1.5rem] bg-surface text-ink shadow-[0_40px_90px_-28px_rgb(0_0_0/0.85)] ring-1 ring-white/25">
      {closeTo && (
        <Link to={closeTo} aria-label="Close and return to the home page" className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full text-muted hover:bg-gray-50 hover:text-ink">
          <X className="size-5" aria-hidden />
        </Link>
      )}
      <div className="px-4 pt-8 sm:px-9 sm:pt-9">
        {/* keyed so the heading animates again when a screen moves to its next step */}
        <div key={title} className="mb-6 flex flex-col items-center gap-2 text-center">
          {mark ?? <LogoMark className="mb-2 size-12 drop-shadow-[0_10px_18px_rgb(51_167_245/0.4)]" />}
          <Dialog.Title asChild>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
          </Dialog.Title>
          {subtitle && <p className="max-w-[40ch] text-[15px] leading-6 text-muted">{subtitle}</p>}
          {step && (
            <div role="img" aria-label={`Step ${step.current} of ${step.total}`} className="mt-2 flex gap-1.5">
              {Array.from({ length: step.total }, (_, i) => (
                <span key={i} className={cn('h-1.5 w-9 rounded-full', i < step.current ? 'bg-action' : 'bg-gray-100')} />
              ))}
            </div>
          )}
        </div>
        {children}
      </div>
      {footer && <div className="px-4 pt-5 text-center text-sm text-ink-soft sm:px-9">{footer}</div>}
      <div aria-hidden className="h-7 sm:h-8" />
    </div>
  )
}
