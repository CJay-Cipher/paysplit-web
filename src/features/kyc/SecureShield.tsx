export type ShieldMark = 'lock' | 'check' | 'clock' | 'alert'

// Drawn in the card's navy so it stands out on the filled shield.
const MARK = '#0f324a'

/** A solid shield with a mark on it, in the current text colour. It reads as "protected" at a glance. */
export function SecureShield({ mark, className }: { mark: ShieldMark; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 1.5 3.5 4.7v6.4c0 5.3 3.5 9.7 8.5 11.4 5-1.7 8.5-6.1 8.5-11.4V4.7z" fill="currentColor" />
      <g fill="none" stroke={MARK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {mark === 'lock' && (
          <>
            <path d="M9.7 11V9.4a2.3 2.3 0 0 1 4.6 0V11" />
            <rect x="8.2" y="11" width="7.6" height="5.6" rx="1.4" fill={MARK} />
          </>
        )}
        {mark === 'check' && <path d="m8.3 11.9 2.6 2.6 4.8-5" strokeWidth="2.2" />}
        {mark === 'clock' && (
          <>
            <circle cx="12" cy="11.8" r="4.6" />
            <path d="M12 9.5v2.4l1.6 1" />
          </>
        )}
        {mark === 'alert' && <path d="M12 7.6v5.2M12 16.1v.1" strokeWidth="2.4" />}
      </g>
    </svg>
  )
}
