import { useEffect, useId, useRef, useState } from 'react'

const COUNT_MS = 900
/** Lets the dialog holding the ring arrive before it starts to fill. */
const DELAY_MS = 150

const prefersStill = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs from zero (or from wherever it has got to) up to the target, easing out. */
function useCountUp(target: number) {
  const [still] = useState(prefersStill)
  const [shown, setShown] = useState(0)
  const reached = useRef(0)
  useEffect(() => {
    if (still) return
    const from = reached.current
    let start: number | null = null
    let frame = requestAnimationFrame(function step(now) {
      start ??= now + DELAY_MS
      const t = Math.min(Math.max((now - start) / COUNT_MS, 0), 1)
      reached.current = from + (target - from) * (1 - (1 - t) ** 3)
      setShown(reached.current)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, still])
  return still ? target : shown
}

/**
 * Circular progress (used for the onboarding percentage). The arc and the number fill up when it appears;
 * assistive technology is given the real value straight away.
 */
export function ProgressRing({ percent, size = 120, label }: { percent: number; size?: number; label: string }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)))
  const shown = useCountUp(value)
  const gradient = useId().replace(/:/g, '')
  const stroke = Math.max(5, Math.round(size / 11))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#33A7F5" />
            <stop offset="1" stopColor="#0a7ac5" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#d6edfd" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradient})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
          // a round cap would leave a dot on an empty ring
          opacity={shown < 0.5 ? 0 : 1}
        />
      </svg>
      <span aria-hidden className="absolute inset-0 grid place-items-center font-semibold tabular-nums text-ink" style={{ fontSize: Math.round(size * 0.23) }}>
        {Math.round(shown)}%
      </span>
    </div>
  )
}
