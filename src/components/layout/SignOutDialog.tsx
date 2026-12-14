import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** Ends the session and leaves the page */
  onConfirm: () => Promise<void>
}

export function SignOutDialog({ open, onOpenChange, onConfirm }: Props) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      placement="top-right"
      align="left"
      hideClose
      title="Sign out of Paysplit?"
      description="If you sign out, you'll need to sign in again to access your account."
      footer={
        <div className="flex gap-3">
          <Button variant="outline" fullWidth onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            loading={busy}
            onClick={async () => {
              setBusy(true)
              await onConfirm()
            }}
          >
            Sign out
          </Button>
        </div>
      }
    />
  )
}
