import { Suspense, type ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Percent, SendHorizontal, Target } from 'lucide-react'
import { Spinner } from '@/components/ui/Feedback'
import { Logo, LogoMark } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'

interface AuthCardProps {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Replaces the logo mark above the title, e.g. with a success tick. */
  mark?: ReactNode
}

const POINTS = [
  { icon: Percent, title: 'Automatic splits', body: 'Every salary is shared out the moment it lands.' },
  { icon: Target, title: 'Goals you can see', body: 'Wallets with targets and clear progress.' },
  { icon: SendHorizontal, title: 'People paid on time', body: 'Beneficiaries receive their share by themselves.' },
]

/**
 * The frame around the sign-in screens. As a parent route it stays put while only the card changes.
 * `centered` drops the side text, for a one-off screen such as the welcome.
 */
export function AuthLayout({ children, centered = false }: { children?: ReactNode; centered?: boolean }) {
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

      <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-3 py-5 sm:px-10 sm:py-7">
        <Link to="/" aria-label="Paysplit home" className="rounded-lg focus-visible:outline-white">
          <Logo dark />
        </Link>
      </header>

      <div
        className={cn(
          'mx-auto grid w-full flex-1 items-center gap-8 px-3 pb-10 pt-2 sm:px-10 lg:pb-14',
          centered ? 'max-w-[760px]' : 'max-w-[1440px] lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-16 xl:gap-24',
        )}
      >
        {!centered && (
          <div className="page-enter hidden lg:block" aria-hidden>
            <div className="flex flex-col items-start gap-8">
              <p className="max-w-[15ch] font-display text-[clamp(2.5rem,min(4.6vw,8.4vh),4.5rem)] font-bold leading-[1.02] tracking-tight">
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
            </div>
          </div>
        )}

        <main id="main" className={cn('mx-auto w-full', centered ? 'max-w-[640px]' : 'max-w-[520px]')}>
          {!centered && (
            <p aria-hidden className="mx-auto mb-6 hidden max-w-[24ch] text-center font-display text-3xl font-bold leading-tight tracking-tight text-white/95 sm:block lg:hidden">
              We automate salary partitions that ignite financial clarity.
            </p>
          )}
          {children ?? (
            <Suspense
              fallback={
                <div className="grid h-80 place-items-center">
                  <Spinner />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  )
}

export function AuthCard({ title, subtitle, children, footer, mark }: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className="auth-card relative overflow-hidden rounded-[1.75rem] bg-surface text-ink shadow-[0_40px_80px_-32px_rgb(0_0_0/0.8)] ring-1 ring-white/25"
    >
      <span aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-primary-400 to-transparent" />
      <div className="px-5 pt-8 sm:px-9 sm:pt-10">
        {/* keyed so the heading animates again when a screen moves to its next step */}
        <div key={title} className="mb-7 flex flex-col items-center gap-2 text-center">
          {mark ?? <LogoMark className="mb-3 size-14 drop-shadow-[0_10px_20px_rgb(51_167_245/0.45)]" />}
          <h1 id="auth-title" className="font-display text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">
            {title}
          </h1>
          {subtitle && <p className="max-w-[40ch] text-[15px] leading-6 text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
      {footer && <div className="px-5 pt-6 text-center text-sm text-ink-soft sm:px-9">{footer}</div>}
      <div aria-hidden className="h-7 sm:h-9" />
    </section>
  )
}
