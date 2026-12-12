import { useState } from 'react'
import { Button } from './Button'
import { FormError } from './Feedback'
import { Modal } from './Modal'
import { errorMessage } from '@/lib/api'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  /** Runs when confirmed. Throw to keep the dialog open and show the error. */
  onConfirm: () => Promise<unknown>
  danger?: boolean
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, danger = true }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handle = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setError(null)
          onOpenChange(next)
        }
      }}
      size="sm"
      title={title}
      description={description}
      footer={
        <div className="flex gap-3">
          <Button variant="outline" fullWidth disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} fullWidth loading={busy} onClick={handle}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <FormError message={error} />
    </Modal>
  )
}
