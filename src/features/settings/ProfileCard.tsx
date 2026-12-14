import { useRef, useState } from 'react'
import { ArrowRight, Check, Copy, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { kycStatusInfo } from '@/features/kyc/status'
import { errorMessage } from '@/lib/api'
import { formatMonthYear } from '@/lib/format'
import { useRemovePhoto, useUploadPhoto } from './api'
import type { Profile } from './types'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']

/** Who the account belongs to: photo and name, the account facts, then the photo button, as the design has it. */
export function ProfileCard({ profile }: { profile: Profile }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const photoButton = useRef<HTMLButtonElement>(null)
  const upload = useUploadPhoto()
  const remove = useRemovePhoto()
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const status = kycStatusInfo(profile.kycStatus)
  const verified = status.state === 'approved'

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    if (!TYPES.includes(file.type)) return setError('Choose a PNG, JPG or WebP image.')
    if (file.size > MAX_BYTES) return setError('That image is larger than 5 MB. Choose a smaller one.')
    try {
      await upload.mutateAsync(file)
      toast.success('Profile photo updated.')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  // A failure is thrown to the confirm dialog, which stays open and shows it.
  const onRemove = async () => {
    await remove.mutateAsync()
    toast.success('Profile photo removed.')
    // "Remove photo" goes away with the photo, so focus moves to the button that stays.
    window.setTimeout(() => photoButton.current?.focus(), 0)
  }

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account ID copied.')
    } catch {
      toast.error("We couldn't copy that. Select the ID and copy it manually.")
    }
  }

  const StatusIcon = verified ? ShieldCheck : ShieldAlert
  const accountId = profile.accountId

  return (
    <div className="flex flex-col rounded-[1.5rem] border border-primary-100 bg-gradient-to-b from-primary-50 to-surface to-70% p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-4">
        <Avatar src={profile.profileImageUrl} firstName={profile.firstName} lastName={profile.lastName} className="size-16 shrink-0 text-xl ring-4 ring-surface sm:size-[72px] sm:text-2xl" />
        <div className="min-w-0">
          <h2 className="break-words font-display text-lg font-bold leading-6 tracking-tight text-ink sm:text-xl sm:leading-7">
            {profile.firstName} {profile.lastName}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {profile.tier !== null && <span className="text-[13px] text-muted">Tier {profile.tier}</span>}
            <Badge tone={status.tone} className="gap-1">
              <StatusIcon className="size-3.5" aria-hidden />
              {verified ? 'Verified' : status.state === 'not_started' ? 'Not verified' : status.label}
            </Badge>
          </div>
        </div>
      </div>

      <dl className="mt-4 border-t border-primary-100 pt-2 text-[13px] sm:text-sm">
        <div className="flex min-h-9 items-center justify-between gap-3">
          <dt className="shrink-0 text-muted">Account ID</dt>
          <dd className="flex min-w-0 items-center gap-1 font-medium text-ink">
            <span className="break-all">{accountId ?? '-'}</span>
            {accountId && (
              <button type="button" onClick={() => void copyId(accountId)} aria-label="Copy account ID" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-primary-100">
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              </button>
            )}
          </dd>
        </div>
        <div className="flex min-h-9 items-center justify-between gap-3">
          <dt className="text-muted">Member since</dt>
          <dd className="font-medium text-ink">{formatMonthYear(profile.memberSince)}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-col gap-2 pt-3">
        {!verified && (
          <Link to="/kyc" className="flex h-10 items-center justify-center gap-2 rounded-control bg-action px-4 text-[13px] font-medium text-white transition-colors hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-11 sm:text-sm">
            Verify your identity <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
        <Button ref={photoButton} variant="ghost" fullWidth loading={upload.isPending} onClick={() => input.current?.click()} title="PNG, JPG or WebP, up to 5 MB" className="border border-action/50 bg-surface">
          {profile.profileImageUrl ? 'Change profile photo' : 'Add profile photo'}
        </Button>
        <input ref={input} type="file" accept={TYPES.join(',')} hidden aria-label="Upload profile photo" onChange={(e) => void onFile(e.target.files?.[0])} />
        {profile.profileImageUrl && (
          <button
            type="button"
            onClick={() => {
              setError(null)
              setConfirmingRemove(true)
            }}
            className="mx-auto min-h-6 rounded-full px-2 text-xs font-medium text-danger-ink hover:underline"
          >
            Remove photo
          </button>
        )}
        {error && <FormError message={error} />}
      </div>
      <ConfirmDialog
        open={confirmingRemove}
        onOpenChange={setConfirmingRemove}
        title="Remove photo?"
        description="Your initials will show instead. You can add a new photo at any time."
        confirmLabel="Remove photo"
        onConfirm={onRemove}
      />
    </div>
  )
}
