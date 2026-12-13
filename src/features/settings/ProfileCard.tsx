import { useRef, useState } from 'react'
import { Camera, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { kycStatusInfo } from '@/features/kyc/status'
import { errorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useRemovePhoto, useUploadPhoto } from './api'
import type { Profile } from './types'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']

/** Who the account belongs to: photo, name and verification, left aligned as the design has it. */
export function ProfileCard({ profile }: { profile: Profile }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const upload = useUploadPhoto()
  const remove = useRemovePhoto()
  const [error, setError] = useState<string | null>(null)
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

  const onRemove = async () => {
    setError(null)
    try {
      await remove.mutateAsync()
      toast.success('Profile photo removed.')
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const StatusIcon = verified ? ShieldCheck : ShieldAlert
  const facts = [
    ['Member since', profile.memberSince ? formatDate(profile.memberSince) : '-'],
    ['Account tier', profile.tier !== null ? `Tier ${profile.tier}` : '-'],
  ]

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-line bg-surface shadow-card">
      <div className="flex items-center gap-4 p-4 sm:p-5">
        <div className="relative shrink-0">
          <Avatar src={profile.profileImageUrl} firstName={profile.firstName} lastName={profile.lastName} className="size-[72px] text-2xl ring-2 ring-primary-200 ring-offset-2" />
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={upload.isPending}
            aria-label={profile.profileImageUrl ? 'Change photo' : 'Add photo'}
            title="PNG, JPG or WebP, up to 5 MB"
            className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full border-2 border-surface bg-action text-white transition-transform hover:scale-105"
          >
            {upload.isPending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Camera className="size-3.5" aria-hidden />}
          </button>
          <input ref={input} type="file" accept={TYPES.join(',')} className="sr-only" aria-label="Upload profile photo" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-display text-lg font-bold leading-6 tracking-tight text-ink">
            {profile.firstName} {profile.lastName}
          </h2>
          <p className="break-all text-[13px] leading-5 text-muted">{profile.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge tone={status.tone} className="gap-1">
              <StatusIcon className="size-3.5" aria-hidden />
              {verified ? 'Verified' : status.state === 'not_started' ? 'Not verified' : status.label}
            </Badge>
            {profile.profileImageUrl && (
              <button type="button" onClick={() => void onRemove()} disabled={remove.isPending} className="rounded-full text-xs font-medium text-danger-ink hover:underline">
                {remove.isPending ? 'Removing…' : 'Remove photo'}
              </button>
            )}
          </div>
        </div>
      </div>
      {error && (
        <div className="px-4 pb-4 sm:px-5">
          <FormError message={error} />
        </div>
      )}
      <dl className="grid grid-cols-2 divide-x divide-line border-t border-line bg-panel">
        {facts.map(([label, value]) => (
          <div key={label} className="px-4 py-3 sm:px-5">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
