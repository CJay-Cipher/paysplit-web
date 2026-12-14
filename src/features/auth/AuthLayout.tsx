import { createContext, useContext, useRef, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'

/** True where the card sits on a page of its own (admin sign-in) rather than in a dialog. */
const OnPage = createContext(false)

export function AuthPage({ children }: { children: ReactNode }) {
  return <OnPage.Provider value>{children}</OnPage.Provider>
}

interface AuthDialogProps {
  open: boolean
  /** Called on Escape. Without it the dialog can only be left through its own buttons. */
  onClose?: () => void
  children: ReactNode
}

/** The sign-in card's place: centred over the dimmed landing page, as in the design. */
export function AuthDialog({ open, onClose, children }: AuthDialogProps) {
  // There is no Dialog.Trigger (a route opens this), so remember what to hand focus back to.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose?.()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#03060b]/70 backdrop-blur-sm data-[state=closed]:animate-[fade-out_110ms_ease-in_forwards] data-[state=open]:animate-[fade_140ms_ease-out]"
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
              className="w-full max-w-[460px] outline-none data-[state=closed]:animate-[sink_110ms_ease-in_forwards]"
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
  /** Where this screen sits in a multi-step flow, counted from 1. */
  step?: { current: number; total: number }
  /** Shows a close button that leads here. */
  closeTo?: string
}

export function AuthCard({ title, subtitle, children, footer, step, closeTo }: AuthCardProps) {
  const onPage = useContext(OnPage)
  const heading = <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
  return (
    <div className={cn(
        'auth-card relative overflow-hidden rounded-[1.5rem] text-ink',
        // in a dialog it is a card; on a page of its own the form sits straight on the page
        !onPage && 'bg-surface shadow-[0_40px_90px_-28px_rgb(0_0_0/0.85)] ring-1 ring-white/25',
      )}>
      {closeTo && (
        <Link to={closeTo} aria-label="Close and return to the home page" className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full text-muted hover:bg-gray-50 hover:text-ink">
          <X className="size-5" aria-hidden />
        </Link>
      )}
      <div className="px-6 pt-8 max-[359px]:px-4 sm:px-11 sm:pt-10">
        {/* keyed so the heading animates again when a screen moves to its next step */}
        <div key={title} className="mb-6 flex flex-col items-center gap-2 text-center">
          <LogoMark className="mb-1.5 size-8 brightness-0" />
          {onPage ? heading : <Dialog.Title asChild>{heading}</Dialog.Title>}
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
      {footer && <div className="px-6 pt-5 text-center text-sm text-ink-soft max-[359px]:px-4 sm:px-11">{footer}</div>}
      <div aria-hidden className="h-7 sm:h-10" />
    </div>
  )
}
