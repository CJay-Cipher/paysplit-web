import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

const widths = { sm: 'sm:max-w-[400px]', md: 'sm:max-w-[480px]', lg: 'sm:max-w-[540px]', xl: 'sm:max-w-[678px]' }
const placements = {
  center: 'sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2',
  // Under the avatar, where the Figma puts the account, sign-out and setup panels.
  'top-right': 'sm:left-auto sm:right-4 sm:top-4 lg:right-6',
}

// The last thing focused on the page itself. One dialog can replace another (account panel, then sign out), and by
// then the button that opened the second one is gone, so focus goes back here instead.
let pageFocus: HTMLElement | null = null
document.addEventListener('focusin', (e) => {
  if (e.target instanceof HTMLElement && !e.target.closest('[role="dialog"]')) pageFocus = e.target
})

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  size?: keyof typeof widths
  placement?: keyof typeof placements
  /** Hide the visible title (it stays available to screen readers) */
  hideTitle?: boolean
  hideClose?: boolean
  footer?: ReactNode
  /** Shown above the title, e.g. a success tick. */
  mark?: ReactNode
  children?: ReactNode
  align?: 'left' | 'center'
  className?: string
  /** Block closing by overlay click / escape (e.g. while submitting) */
  dismissible?: boolean
  /** Off keeps a stray tap outside from closing it; the close button and Escape still do. */
  closeOnOutside?: boolean
  /** Lets the keyboard scroll a body that may hold nothing to focus */
  focusableBody?: boolean
  /** Less space around the title, body and footer, for dialogs that are mostly a list of facts. */
  compact?: boolean
  /** Opens with focus on the dialog itself, so no button looks already chosen. For dialogs that open unasked. */
  quietFocus?: boolean
}

/** Accessible modal (focus trap, escape to close, labelled). Becomes a bottom sheet on phones. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  size = 'lg',
  placement = 'center',
  hideTitle,
  hideClose,
  footer,
  mark,
  children,
  align = 'center',
  className,
  dismissible = true,
  closeOnOutside = true,
  focusableBody,
  quietFocus,
  compact,
}: ModalProps) {
  // These dialogs are opened by plain buttons (no Dialog.Trigger), so Radix does not know where to send focus on close.
  const opener = useRef<HTMLElement | null>(null)
  const [scrolled, setScrolled] = useState(false)
  // A hidden title with no description takes no room: the content brings its own heading.
  const bare = hideTitle && !description
  return (
    <Dialog.Root open={open} onOpenChange={(next) => (dismissible || next) && onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[4px] data-[state=open]:animate-[fade_100ms_ease-out]" />
        <Dialog.Content
          className={cn(
            'fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden bg-surface shadow-modal outline-none',
            'bottom-0 left-0 rounded-t-[1.25rem] sm:bottom-auto sm:rounded-modal',
            placements[placement],
            'data-[state=open]:animate-[rise_130ms_ease-out]',
            widths[size],
            className,
          )}
          onOpenAutoFocus={(e) => {
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
            setScrolled(false)
            if (quietFocus) {
              e.preventDefault()
              ;(e.currentTarget as HTMLElement).focus()
            }
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            const own = opener.current
            const target = own?.isConnected && own !== document.body ? own : pageFocus
            target?.focus()
          }}
          onEscapeKeyDown={(e) => {
            // Escape first closes an open suggestion list (SearchSelect), and only then the dialog.
            const inList = document.activeElement?.matches('[role="combobox"][aria-expanded="true"]')
            if (!dismissible || inList) e.preventDefault()
          }}
          onPointerDownOutside={(e) => !(dismissible && closeOnOutside) && e.preventDefault()}
          onInteractOutside={(e) => !(dismissible && closeOnOutside) && e.preventDefault()}
        >
          {!hideClose && (
            <Dialog.Close
              aria-label="Close"
              // level with the middle of the title, wherever the title sits
              className={cn('absolute z-10 grid size-9 place-items-center rounded-full text-ink-soft hover:bg-gray-50', compact ? 'right-2 top-2.5 sm:right-3 sm:top-3.5' : 'right-4 top-5')}
            >
              <X className="size-5" aria-hidden />
            </Dialog.Close>
          )}
          {/* The title and close button stay put; only what is under them scrolls, so nothing slides beneath the button. */}
          <header
            className={
              bare
                ? 'sr-only'
                : cn(
                    'flex shrink-0 flex-col gap-1.5 border-b',
                    compact ? 'px-3 pb-2 pt-3.5 sm:px-4 sm:pt-[1.125rem]' : 'px-4 pb-3 pt-6 sm:px-6',
                    scrolled ? 'border-line' : 'border-transparent',
                    align === 'center' ? cn('items-center text-center', !hideClose && '[&>h2]:px-9') : cn('items-start', !hideClose && '[&>h2]:pr-9'),
                  )
            }
          >
            {mark}
            <Dialog.Title className={cn('font-display text-[22px] font-bold leading-tight text-ink sm:text-2xl', hideTitle && 'sr-only')}>
              {title}
            </Dialog.Title>
            {description ? (
              <Dialog.Description className="max-w-[44ch] text-sm leading-5 text-muted">{description}</Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">{title}</Dialog.Description>
            )}
          </header>
          <div
            tabIndex={focusableBody ? 0 : undefined}
            className={cn('min-h-0 flex-1 overflow-y-auto', compact ? 'px-3 pb-3 sm:px-4 sm:pb-4' : 'px-4 pb-5 sm:px-6', bare ? 'pt-6' : compact ? 'pt-1' : 'pt-2', focusableBody &&'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary-700')}
            onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}
          >
            {children}
          </div>
          {footer && <footer className={cn('border-t border-line bg-surface', compact ? 'px-3 py-2 sm:px-4' : 'px-4 py-4 sm:px-6')}>{footer}</footer>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
