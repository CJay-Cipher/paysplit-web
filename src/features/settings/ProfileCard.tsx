import { useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { FormError } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useRemovePhoto, useUploadPhoto } from './api'
import type { Profile } from './types'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']

export function ProfileCard({ profile }: { profile: Profile }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const upload = useUploadPhoto()
  const remove = useRemovePhoto()
  const [error, setError] = useState<string | null>(null)
  const verified = profile.kycStatus === 'approved'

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

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Avatar src={profile.profileImageUrl} firstName={profile.firstName} lastName={profile.lastName} className="size-20 text-2xl sm:size-24 sm:text-3xl" />
        <div>
          <h2 className="text-lg font-semibold text-ink sm:text-xl">
            {profile.firstName} {profile.lastName}
          </h2>
          <p className="mt-0.5 break-all text-sm text-muted">{profile.email}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge tone={verified ? 'success' : 'warning'}>{verified ? 'Identity verified' : 'Identity not verified'}</Badge>
          {profile.tier !== null && <Badge tone="info">Tier {profile.tier}</Badge>}
        </div>
        {profile.memberSince && <p className="text-[13px] text-muted">Member since {formatDate(profile.memberSince)}</p>}

        <input ref={input} type="file" accept={TYPES.join(',')} className="sr-only" aria-label="Upload profile photo" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
          <Button variant="outline" size="sm" fullWidth loading={upload.isPending} onClick={() => input.current?.click()}>
            <Camera className="size-4" aria-hidden /> {profile.profileImageUrl ? 'Change photo' : 'Add photo'}
          </Button>
          {profile.profileImageUrl && (
            <Button variant="ghost" size="sm" fullWidth loading={remove.isPending} onClick={() => void onRemove()}>
              <Trash2 className="size-4" aria-hidden /> Remove
            </Button>
          )}
        </div>
        <div className="w-full text-left">
          <FormError message={error} />
        </div>
        <p className="text-xs text-muted">PNG, JPG or WebP, up to 5 MB.</p>
      </div>
    </Card>
  )
}
