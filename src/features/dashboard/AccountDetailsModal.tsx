import { useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import type { SalaryAccount } from './types'

interface AccountDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: SalaryAccount | undefined
  onSignOut: () => void
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium text-ink">{children}</dd>
    </div>
  )
}

export function AccountDetailsModal({ open, onOpenChange, account, onSignOut }: AccountDetailsModalProps) {
  const toast = useToast()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const active = account?.status === 'active' && Boolean(account.accountNumber)

  const copy = async () => {
    if (!account?.accountNumber) return
    try {
      await navigator.clipboard.writeText(account.accountNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account number copied.')
    } catch {
      toast.error("We couldn't copy that. Select the number and copy it manually.")
    }
  }

  const shareText = account ? `Please pay my salary into this account.\nAccount name: ${account.accountName ?? '-'}\nBank: ${account.bankName ?? '-'}\nAccount number: ${account.accountNumber ?? '-'}` : ''
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const share = async () => {
    try {
      if (canShare) await navigator.share({ title: 'My salary account', text: shareText })
      else {
        await navigator.clipboard.writeText(shareText)
        toast.success('Account details copied. Paste them into a message or email.')
      }
    } catch (e) {
      // Closing the share sheet is not an error.
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast.error("We couldn't share that. Copy the account number instead.")
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Account details"
      description="Ask your employer to pay your salary into this account."
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              onOpenChange(false)
              onSignOut()
            }}
          >
            Log Out
          </Button>
          <Button
            fullWidth
            onClick={() => {
              onOpenChange(false)
              navigate('/settings')
            }}
          >
            View Profile
          </Button>
        </div>
      }
    >
      {active && account ? (
        <>
        <dl>
          <Row label="Account name">{account.accountName ?? '-'}</Row>
          <Row label="Bank">{account.bankName ?? '-'}</Row>
          <Row label="Account number">
            <span className="inline-flex items-center gap-2">
              <span className="tabular-nums tracking-wide">{account.accountNumber}</span>
              <button
                type="button"
                onClick={() => void copy()}
                aria-label="Copy account number"
                className="grid size-8 place-items-center rounded-full text-action-ink hover:bg-primary-50 focus-visible:outline-2"
              >
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              </button>
            </span>
          </Row>
          <Row label="Status">
            <Badge tone="success">Active</Badge>
          </Row>
        </dl>
        <Button variant="outline" fullWidth className="mt-3" onClick={() => void share()}>
          <Share2 className="size-4" aria-hidden /> Share account details
        </Button>
        </>
      ) : (
        <div className="rounded-[1rem] bg-panel p-4 text-sm text-ink-soft">
          <p className="font-medium text-ink">Your salary account isn't ready yet.</p>
          <p className="mt-1">
            {account?.actionRequired === 'add_bvn_or_nin'
              ? 'We need your BVN or NIN to open it.'
              : account?.status === 'pending'
                ? 'It is being set up and usually takes a few minutes.'
                : 'Finish identity verification and we will open it for you.'}
          </p>
          <Link to="/kyc" onClick={() => onOpenChange(false)} className="mt-3 inline-block font-medium text-action-ink hover:underline">
            Go to verification
          </Link>
        </div>
      )}
    </Modal>
  )
}
