/** Circular progress (used for the onboarding percentage). */
export function ProgressRing({ percent, size = 120, label }: { percent: number; size?: number; label: string }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)))
  const stroke = Math.max(8, Math.round(size / 11))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#d6edfd" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2986c4"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
        />
      </svg>
      <span aria-hidden className="absolute inset-0 grid place-items-center text-xl font-semibold text-ink">
        {value}%
      </span>
    </div>
  )
}
