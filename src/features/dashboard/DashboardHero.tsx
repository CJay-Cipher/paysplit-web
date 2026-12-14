import type { ReactNode } from 'react'

interface DashboardHeroProps {
  title: string
  date: string
  actions: ReactNode
  /** The next-step card that sits in the middle, on the bottom edge of the band. */
  children: ReactNode
}

/**
 * The dark band from the design: greeting on the left, next step in the middle, actions on the right.
 * It runs edge to edge under the header; its contents share the left and right edges of the cards below (no inset of its own).
 */
export function DashboardHero({ title, date, actions, children }: DashboardHeroProps) {
  return (
    <section
      aria-label="Overview"
      data-bleed
      className="relative isolate mx-[calc(50%-50vw)] -mt-4 overflow-hidden bg-[#06080c] px-[calc(50vw-50%)] pt-5 text-white sm:-mt-6 sm:pt-6"
    >
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#020305_0%,#0c141d_100%)]" />
      {/* soft drifting glows and a few faint rings */}
      <div aria-hidden className="ambient absolute -bottom-40 -right-24 -z-10 size-[30rem] animate-[drift_16s_ease-in-out_infinite] rounded-full bg-[#33A7F5]/30 blur-[110px]" />
      <div aria-hidden className="ambient absolute -left-32 -top-40 -z-10 size-[24rem] animate-[drift_20s_ease-in-out_infinite_reverse] rounded-full bg-[#8B3DF5]/20 blur-[110px]" />
      <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -right-20 -top-40 -z-10 size-[440px] text-white opacity-[0.06]" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="200" cy="200" r="60" />
        <circle cx="200" cy="200" r="110" />
        <circle cx="200" cy="200" r="160" />
        <circle cx="200" cy="200" r="198" />
      </svg>

      <div className="grid grid-cols-1 gap-4 lg:min-h-[220px] lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)_auto] lg:items-end lg:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)_minmax(0,1fr)]">
        <div className="lg:pb-7">
          <h1 className="font-display text-xl font-bold tracking-tight sm:text-[32px] sm:leading-10">{title}</h1>
          <p className="mt-1 text-[13px] text-white/70 sm:text-sm">{date}</p>
        </div>
        {/* last on phones, so the card can sit on the bottom edge of the band */}
        <div className="order-last lg:order-none">{children}</div>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3 lg:justify-end lg:pb-7">{actions}</div>
      </div>
    </section>
  )
}
