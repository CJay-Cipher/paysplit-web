const KNOB = 20
const STRIPES = 'repeating-linear-gradient(135deg, #111827 0 4px, #303a4d 4px 8px)'

/** Progress to a savings target: the design's striped bar with a round knob. */
export function GoalBar({ value, label }: { value: number; label: string }) {
  // The knob travels inside the track, so it never hangs off either end.
  const spare = (KNOB * (100 - value)) / 100
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="relative h-5">
      <span aria-hidden className="absolute inset-x-0 top-0.5 h-4 rounded-full bg-ink/[0.07]" />
      <span aria-hidden className="absolute left-0 top-0.5 h-4 rounded-full transition-[width] duration-400 ease-out" style={{ width: `calc(${value}% + ${spare}px)`, backgroundImage: STRIPES }} />
      <span
        aria-hidden
        className="absolute top-0 size-5 rounded-full border-2 border-ink bg-surface shadow-sm transition-[left] duration-400 ease-out"
        style={{ left: `calc(${value}% - ${KNOB - spare}px)` }}
      />
    </div>
  )
}
