import { formatDateTime } from '@/lib/format'
import { isLater } from './status'

interface Props {
  remaining?: number
  /** When the server says another try is allowed, if it says. */
  retryAt?: string | null
  /** The last submit was refused for too many tries. */
  hitLimit: boolean
  /** The count is only worth showing below this number. */
  showBelow: number
  daily?: boolean
}

export function AttemptsNote({ remaining, retryAt, hitLimit, showBelow, daily }: Props) {
  const later = isLater(retryAt)
  // A retry time that has passed means a count of zero is out of date.
  if (hitLimit || (remaining === 0 && (later || !retryAt))) {
    return (
      <p role="status" className="rounded-control bg-warning-tint px-3.5 py-3 text-sm text-warning-ink">
        You have used all your attempts{daily ? ' for today' : ''}.{' '}
        {later ? `You can try again after ${formatDateTime(retryAt!)}.` : daily ? 'The limit is daily, so a few hours may not be enough. Try again tomorrow.' : 'Try again later.'}
      </p>
    )
  }
  if (!remaining || remaining >= showBelow) return null
  return (
    <p className="text-center text-[13px] text-muted">
      {remaining} {remaining === 1 ? 'attempt' : 'attempts'} remaining.
    </p>
  )
}
