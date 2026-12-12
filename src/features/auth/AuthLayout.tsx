import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo, LogoMark } from '@/components/ui/Logo'

interface AuthCardProps {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

/** Dark hero backdrop from the Figma, with the form in a white card in front of it. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[#0b0d10] text-white">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_80%_85%,rgba(51,167,245,0.38),transparent_70%),radial-gradient(45%_40%_at_10%_0%,rgba(51,167,245,0.16),transparent_70%),linear-gradient(180deg,#000_0%,#121212_100%)]"
      />
      <header className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-5 sm:px-10">
        <Link to="/" aria-label="Paysplit home">
          <Logo dark />
        </Link>
      </header>
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 pb-16 pt-4 sm:px-10 lg:min-h-[calc(100dvh-88px)] lg:grid-cols-[1fr_540px] lg:gap-16 lg:pb-10">
        <div className="hidden lg:block" aria-hidden>
          <p className="max-w-[12ch] font-display text-[64px] font-bold leading-[1.02] tracking-tight text-white/90">
            We automate salary partitions that ignite financial clarity.
          </p>
        </div>
        <main id="main" className="mx-auto w-full max-w-[540px]">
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
      className="rounded-modal bg-surface text-ink shadow-[0_32px_64px_-24px_rgb(0_0_0/0.7)] ring-1 ring-white/20"
    >
      <div className="px-4 pb-6 pt-8 sm:px-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <LogoMark className="mb-2 size-12" />
          <h1 id="auth-title" className="font-display text-2xl font-bold sm:text-[28px]">
            {title}
          </h1>
          {subtitle && <p className="max-w-[40ch] text-sm text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
      {footer && <div className="border-t border-line px-4 py-4 text-center text-sm text-ink-soft sm:px-8">{footer}</div>}
    </section>
  )
}
