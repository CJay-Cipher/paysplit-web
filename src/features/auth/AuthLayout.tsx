import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Percent, SendHorizontal, Target } from 'lucide-react'
import { Logo, LogoMark } from '@/components/ui/Logo'

interface AuthCardProps {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

const POINTS = [
  { icon: Percent, title: 'Automatic splits', body: 'Every salary is shared out the moment it lands.' },
  { icon: Target, title: 'Goals you can see', body: 'Wallets with targets and clear progress.' },
  { icon: SendHorizontal, title: 'People paid on time', body: 'Beneficiaries receive their share by themselves.' },
]

const PREVIEW = [
  { label: 'Rent', pct: 40, color: '#33A7F5' },
  { label: 'Emergency fund', pct: 30, color: '#8B3DF5' },
  { label: 'Family support', pct: 20, color: '#34C759' },
]

/** A decorative preview of a salary split. It is not real data, so it is hidden from screen readers. */
function PartitionPreview() {
  return (
    <div
      aria-hidden
      className="hidden w-full max-w-[420px] rounded-[1.5rem] border border-white/10 bg-white/[0.06] p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)] backdrop-blur-xl [@media(min-height:820px)]:xl:block"
    >
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-white/60">Next salary</p>
          <p className="font-display text-3xl font-bold tracking-tight">₦500,000</p>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">25th of the month</span>
      </div>
      <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/10">
        {PREVIEW.map((p) => (
          <div key={p.label} style={{ width: `${p.pct}%`, backgroundColor: p.color }} className="mr-0.5 last:mr-0" />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {PREVIEW.map((p) => (
          <li key={p.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-white/80">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: p.color }} />
              {p.label}
            </span>
            <span className="font-medium text-white">{p.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Dark hero backdrop from the Figma, with the form in a white card in front of it. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-[#06080c] text-white">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#000_0%,#0c1015_100%)]" />
      {/* soft drifting glows */}
      <div aria-hidden className="absolute -right-32 bottom-[-10rem] -z-10 size-[42rem] animate-[drift_14s_ease-in-out_infinite] rounded-full bg-[#33A7F5]/30 blur-[120px]" />
      <div aria-hidden className="absolute -left-40 -top-40 -z-10 size-[30rem] animate-[drift_18s_ease-in-out_infinite_reverse] rounded-full bg-[#8B3DF5]/20 blur-[120px]" />
      {/* faint grid that fades out toward the edges */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent_80%)]"
      />

      <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 py-5 sm:px-10 sm:py-7">
        <Link to="/" aria-label="Paysplit home" className="rounded-lg focus-visible:outline-white">
          <Logo dark />
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-8 px-4 pb-10 pt-2 sm:px-10 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-16 lg:pb-14 xl:gap-24">
        <div className="page-enter hidden lg:block" aria-hidden>
          <div className="flex flex-col items-start gap-8">
            <p className="max-w-[13ch] font-display text-[clamp(2.5rem,min(4.6vw,8.4vh),4.5rem)] font-bold leading-[1.02] tracking-tight">
              We automate salary partitions that ignite{' '}
              <span className="bg-gradient-to-r from-primary-300 to-primary-500 bg-clip-text text-transparent">financial clarity.</span>
            </p>
            <ul className="flex max-w-[34rem] flex-col gap-4">
              {POINTS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-primary-300 ring-1 ring-inset ring-white/15">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-white">{title}</span>
                    <span className="block text-sm text-white/65">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
            <PartitionPreview />
          </div>
        </div>

        <main id="main" className="mx-auto w-full max-w-[520px]">
          <p aria-hidden className="mx-auto mb-6 hidden max-w-[24ch] text-center font-display text-3xl font-bold leading-tight tracking-tight text-white/95 sm:block lg:hidden">
            We automate salary partitions that ignite financial clarity.
          </p>
          {children}
        </main>
      </div>
    </div>
  )
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className="relative animate-[rise_420ms_cubic-bezier(0.2,0.7,0.2,1)_backwards] overflow-hidden rounded-[1.75rem] bg-surface text-ink shadow-[0_40px_80px_-32px_rgb(0_0_0/0.8)] ring-1 ring-white/25"
    >
      <span aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-primary-400 to-transparent" />
      <div className="px-5 pb-7 pt-8 sm:px-9 sm:pb-9 sm:pt-10">
        <div className="mb-7 flex flex-col items-center gap-2 text-center">
          <LogoMark className="mb-3 size-14 drop-shadow-[0_10px_20px_rgb(51_167_245/0.45)]" />
          <h1 id="auth-title" className="font-display text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">
            {title}
          </h1>
          {subtitle && <p className="max-w-[40ch] text-[15px] leading-6 text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
      {footer && <div className="border-t border-line bg-gray-50/70 px-5 py-4 text-center text-sm text-ink-soft sm:px-9 sm:py-5">{footer}</div>}
    </section>
  )
}
