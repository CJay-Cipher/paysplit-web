import { useState } from 'react'
import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

interface AvatarProps {
  src?: string | null
  firstName?: string | null
  lastName?: string | null
  className?: string
}

/** Profile photo, or the person's initials when there is none (or it fails to load). */
export function Avatar({ src, firstName, lastName, className }: AvatarProps) {
  const [failed, setFailed] = useState<string | null>(null)
  const showImage = Boolean(src) && failed !== src
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-100 font-semibold text-primary-800', className)}>
      {showImage ? (
        <img src={src ?? undefined} alt="" onError={() => setFailed(src ?? null)} className="size-full object-cover" />
      ) : (
        <span aria-hidden>{initials(firstName, lastName)}</span>
      )}
    </span>
  )
}
