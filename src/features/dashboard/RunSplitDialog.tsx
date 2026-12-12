import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import { useRunSplit } from './api'
import { runSplitError } from './errors'

export function RunSplitDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useToast()
  const run = useRunSplit()
  const [error, setError] = useState<ReturnType<typeof runSplitError> | null>(null)

  const close = (next: boolean) => {
    if (run.isPending) return
    if (!next) setError(null)
    onOpenChange(next)
  }

  const confirm = async () => {
    setError(null)
    try {
      await run.mutateAsync()
      toast.success('Split complete. Your wallets and recipients have been updated.')
      onOpenChange(false)
    } catch (e) {
      setError(runSplitError(e))
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      size="md"
      title="Run split now?"
      description="We will share what is in your salary account between your active rules, in priority order. Percentages apply to the current balance."
      dismissible={!run.isPending}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button variant="outline" fullWidth onClick={() => close(false)} disabled={run.isPending}>
            Cancel
          </Button>
          <Button fullWidth loading={run.isPending} onClick={() => void confirm()}>
            Run split
          </Button>
        </div>
      }
    >
      <p className="text-sm text-ink-soft">Transfers to recipients leave your account straight away and cannot be undone. Money moved into wallets can be moved back at any time.</p>
      {error && (
        <div className="mt-4">
          <FormError message={error.message} />
          {error.action && (
            <Link to={error.action === 'kyc' ? '/kyc' : '/split-rules'} onClick={() => onOpenChange(false)} className="mt-2 inline-block text-sm font-medium text-action-ink hover:underline">
              {error.action === 'kyc' ? 'Go to verification' : 'Go to split rules'}
            </Link>
          )}
        </div>
      )}
    </Modal>
  )
}
