import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { formatDate } from '@/lib/format'
import { isTouch } from '@/lib/touch'
import { ChangePasswordForm } from './ChangePasswordForm'

/** One line about the password, with the form folded away until asked for, as the design has it. */
export function PasswordPanel({ lastUpdated }: { lastUpdated: string | null }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (open && !isTouch()) panel.current?.querySelector('input')?.focus()
  }, [open])

  const close = () => {
    setOpen(false)
    toggle.current?.focus()
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">Password</p>
          <p className="text-[13px] text-muted">{lastUpdated ? `Last updated ${formatDate(lastUpdated)}` : 'Keep it unique to PaySplit'}</p>
        </div>
        <Button ref={toggle} variant="ghost" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)} className="border border-action/50 bg-surface">
          {open ? 'Cancel' : 'Change password'}
        </Button>
      </div>
      <div id={panelId} ref={panel}>
        {open && (
          <div className="tab-enter mt-4 border-t border-line pt-4">
            <ChangePasswordForm onDone={close} />
          </div>
        )}
      </div>
    </>
  )
}
