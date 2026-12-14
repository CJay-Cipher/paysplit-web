const appear = 'animate-[pop_420ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]'

/** A tick that draws itself inside two soft halos, with a few flecks around it. */
export function SuccessMark() {
  return (
    <span aria-hidden className="relative mb-6 mt-2 grid size-16 place-items-center">
      <span className={`${appear} absolute -inset-4 rounded-full bg-primary-500/[0.07]`} style={{ animationDelay: '120ms' }} />
      <span className={`${appear} absolute -inset-2 rounded-full bg-primary-500/[0.14]`} style={{ animationDelay: '60ms' }} />
      <span className={`${appear} relative grid size-16 place-items-center rounded-full bg-gradient-to-br from-primary-400 to-action shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_14px_24px_-12px_rgb(10_122_197/0.8)]`}>
        <svg viewBox="0 0 24 24" className="size-8 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" pathLength="100" strokeDasharray="100 100" className="ring-in" style={{ animationDelay: '220ms' }} />
        </svg>
      </span>
      <span className={`${appear} absolute -right-6 top-0 size-2 rounded-full bg-warning`} style={{ animationDelay: '420ms' }} />
      <span className={`${appear} absolute -left-7 top-5 size-1.5 rounded-full bg-success`} style={{ animationDelay: '480ms' }} />
      <span className={`${appear} absolute -bottom-1 -right-7 size-1.5 rounded-full bg-primary-500`} style={{ animationDelay: '540ms' }} />
    </span>
  )
}
