import { useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Check, Copy, Share2, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import { useAuth } from '@/features/auth/auth-context'
import { useSalaryAccount } from '@/features/dashboard/api'
import type { SalaryAccount } from '@/features/dashboard/types'
import { useProfile } from '@/features/settings/api'

interface AccountPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSignOut: () => void
}

const iconButton = 'grid size-9 shrink-0 place-items-center rounded-full hover:bg-gray-50'

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}:</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-ink">{children}</dd>
    </div>
  )
}

function ActiveAccount({ account }: { account: SalaryAccount }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!account.accountNumber) return
    try {
      await navigator.clipboard.writeText(account.accountNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account number copied.')
    } catch {
      toast.error("We couldn't copy that. Select the number and copy it manually.")
    }
  }

  const share = async () => {
    const text = `Please pay my salary into this account.\nAccount name: ${account.accountName ?? '-'}\nBank: ${account.bankName ?? '-'}\nAccount number: ${account.accountNumber ?? '-'}`
    try {
      if (typeof navigator.share === 'function') await navigator.share({ title: 'My salary account', text })
      else {
        await navigator.clipboard.writeText(text)
        toast.success('Account details copied. Paste them into a message or email.')
      }
    } catch (e) {
      // Closing the share sheet is not an error.
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast.error("We couldn't share that. Copy the account number instead.")
    }
  }

  return (
    <dl className="flex flex-col gap-4">
      <div>
        <dt className="text-xs text-muted">Account number:</dt>
        <dd className="flex items-center justify-between gap-3">
          <span className="font-display text-[28px] font-medium leading-9 tabular-nums tracking-wide text-ink">{account.accountNumber}</span>
          <span className="flex">
            <button type="button" onClick={() => void share()} aria-label="Share account details" className={`${iconButton} text-ink-soft`}>
              <Share2 className="size-[18px]" aria-hidden />
            </button>
            <button type="button" onClick={() => void copy()} aria-label="Copy account number" className={`${iconButton} text-success-ink`}>
              {copied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
            </button>
          </span>
        </dd>
      </div>
      <Detail label="Account name">{account.accountName ?? '-'}</Detail>
      <Detail label="Bank name">{account.bankName ?? '-'}</Detail>
    </dl>
  )
}

/** Mounted only while the panel is open, so the profile and account are fetched when they are wanted. */
function PanelBody({ onLeave }: { onLeave: () => void }) {
  const { user } = useAuth()
  const profile = useProfile()
  const query = useSalaryAccount()
  const account = query.data
  const tier = profile.data?.tier ?? null
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ')

  return (
    <>
      {/* stays at the top of a short screen, so the close button never scrolls away */}
      <div className="sticky -top-6 z-10 -mx-4 -mt-6 mb-5 flex items-center gap-3 border-b border-line bg-surface px-4 py-4 sm:-mx-6 sm:px-6">
        <Avatar src={user?.profileImageUrl} firstName={user?.firstName} lastName={user?.lastName} className="size-10 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold leading-6 text-ink">{name || 'Your account'}</p>
          <p className="truncate text-xs text-muted">{tier !== null ? `Tier ${tier}` : user?.email}</p>
        </div>
        <Dialog.Close aria-label="Close" className={`${iconButton} -mr-2 text-ink-soft`}>
          <X className="size-5" aria-hidden />
        </Dialog.Close>
      </div>

      {query.isPending ? (
        <div role="status" aria-label="Loading account details" className="space-y-4">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-9 w-48" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="rounded-[1rem] bg-panel p-4 text-sm">
          <p className="font-medium text-ink">We couldn't load your account details.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : account?.status === 'active' && account.accountNumber ? (
        <ActiveAccount account={account} />
      ) : (
        <div className="rounded-[1rem] bg-panel p-4 text-sm text-ink-soft">
          <p className="font-medium text-ink">Your salary account isn't ready yet.</p>
          <p className="mt-1">
            {account?.actionRequired === 'add_bvn_or_nin'
              ? 'We need to verify your identity to open it.'
              : account?.status === 'pending'
                ? 'It is being set up and usually takes a few minutes.'
                : 'Finish identity verification and we will open it for you.'}
          </p>
          <Link to="/kyc" onClick={onLeave} className="mt-3 inline-block font-medium text-action-ink hover:underline">
            Go to verification
          </Link>
        </div>
      )}
    </>
  )
}

/** The panel under the person's avatar: who they are, their salary account, profile and log out. */
export function AccountPanel({ open, onOpenChange, onSignOut }: AccountPanelProps) {
  const navigate = useNavigate()
  const close = () => onOpenChange(false)

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      placement="top-right"
      size="sm"
      title="Your account"
      hideTitle
      hideClose
      footer={
        <div className="flex gap-3">
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              close()
              onSignOut()
            }}
          >
            Log Out
          </Button>
          <Button
            fullWidth
            onClick={() => {
              close()
              navigate('/settings')
            }}
          >
            View Profile
          </Button>
        </div>
      }
    >
      <PanelBody onLeave={close} />
    </Modal>
  )
}
