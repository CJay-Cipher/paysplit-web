import { Clock } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import { Callout } from './Callout'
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
      <Callout icon={Clock} tone="warning" role="status" title={daily ? 'No attempts left today' : 'No attempts left'}>
        {later ? (
          <>
            {/* The date and time stay together, so "AM" is never left on a line of its own. */}
            You can try again after <span className="whitespace-nowrap">{formatDateTime(retryAt!).replace(' | ', ' at ')}.</span>
          </>
        ) : daily ? (
          'The limit is daily, so a few hours may not be enough. Try again tomorrow.'
        ) : (
          'Try again later.'
        )}
      </Callout>
    )
  }
  if (!remaining || remaining >= showBelow) return null
  return (
    <p className="text-center text-[13px] text-muted">
      {remaining} {remaining === 1 ? 'attempt' : 'attempts'} remaining.
    </p>
  )
}
