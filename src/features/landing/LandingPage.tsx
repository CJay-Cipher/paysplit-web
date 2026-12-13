import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { DarkStage } from './DarkStage'
import { Faq } from './Faq'
import { Features } from './Features'
import { HowItWorks } from './HowItWorks'
import { after, enterOnce, playInView } from './play'
import { ProductPreview } from './ProductPreview'

const primary =
  'inline-flex h-12 items-center justify-center gap-2 rounded-control bg-action px-6 text-base font-medium text-white shadow-[0_8px_20px_-8px_rgb(10_122_197/0.8)] transition-[background-color,transform] hover:bg-action-hover active:scale-[0.98]'
const navLink = 'rounded-full px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-white'
const wrap = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8'

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-page">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <header className="absolute inset-x-0 top-0 z-10 text-white">
        <div className={`${wrap} hero-in flex h-20 items-center justify-between gap-3`}>
          <Link to="/" aria-label="Paysplit home" className="rounded-lg focus-visible:outline-white">
            <Logo dark />
          </Link>
          <nav aria-label="Page sections" className="hidden items-center gap-1 md:flex">
            <a href="#how" className={navLink}>
              How it works
            </a>
            <a href="#features" className={navLink}>
              Features
            </a>
            <a href="#faq" className={navLink}>
              Questions
            </a>
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link to="/login" className={`${navLink} whitespace-nowrap`}>
              Log in
            </Link>
            <Link
              to="/signup"
              className="inline-flex h-10 items-center whitespace-nowrap rounded-control bg-white px-4 text-sm font-medium text-ink hover:bg-primary-50 focus-visible:outline-white"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
      {/* the hero is exactly one screen tall; on small screens the preview fades out at the bottom edge */}
      <div className="relative isolate flex h-svh min-h-[600px] flex-col overflow-hidden pt-20 text-white">
        <DarkStage />
        <div className={`${wrap} flex min-h-0 flex-1 flex-col gap-8 pt-4 sm:gap-10 sm:pt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:py-8`}>
          <div className="flex shrink-0 flex-col items-center gap-5 text-center sm:gap-6 lg:items-start lg:text-left">
            <h1 style={{ animationDelay: '50ms' }} className="hero-in max-w-[16ch] text-balance font-display text-[clamp(2.25rem,6vw,4rem)] font-bold leading-[1.06] tracking-tight lg:text-[clamp(2.5rem,4.2vw,4rem)]">
              We automate salary partitions that ignite{' '}
              <span className="sheen bg-[linear-gradient(100deg,#85caf9_0%,#33a7f5_35%,#e8f5fe_50%,#33a7f5_65%,#85caf9_100%)] bg-clip-text text-transparent">financial clarity.</span>
            </h1>
            <p style={{ animationDelay: '100ms' }} className="hero-in max-w-[46ch] text-base leading-7 text-white/70 sm:text-lg">
              Decide once where your salary should go. Paysplit moves it to your savings, bills and people every payday.
            </p>
            <div style={{ animationDelay: '150ms' }} className="hero-in flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link to="/signup" className={`${primary} focus-visible:outline-white`}>
                Create account <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a
                href="#how"
                className="inline-flex h-12 items-center justify-center rounded-control border border-white/25 bg-white/5 px-6 text-base font-medium text-white hover:bg-white/10 focus-visible:outline-white"
              >
                See how it works
              </a>
            </div>
          </div>
          <div className="mx-auto min-h-0 w-full max-w-[520px] flex-1 [mask-image:linear-gradient(to_bottom,black_calc(100%-5rem),transparent)] lg:flex-none lg:[mask-image:none]">
            <ProductPreview />
          </div>
        </div>
      </div>

        <HowItWorks className={wrap} />
        <Features className={wrap} />
        <Faq className={wrap} />

        <div className={`${wrap} pb-20 sm:pb-28`}>
          <section ref={playInView} aria-labelledby="start-title" className="reveal relative isolate overflow-hidden rounded-card px-6 py-14 text-center text-white sm:py-20">
            <DarkStage />
            <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute left-1/2 top-0 -z-10 size-[640px] -translate-x-1/2 -translate-y-1/2 text-white opacity-10" fill="none" stroke="currentColor">
              {[80, 130, 180].map((r, i) => (
                <circle key={r} cx="200" cy="200" r={r} style={after(i * 250)} className="play play-radar" />
              ))}
            </svg>
            <div ref={enterOnce}>
              <h2 id="start-title" className="mx-auto max-w-[18ch] text-balance font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
                Give your next salary a plan
              </h2>
              <p className="mx-auto mt-4 max-w-[40ch] text-white/70 sm:text-lg">Setting up takes a few minutes.</p>
            </div>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/signup" className={`${primary} focus-visible:outline-white`}>
                Get started <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center rounded-control border border-white/25 bg-white/5 px-6 text-base font-medium text-white hover:bg-white/10 focus-visible:outline-white"
              >
                I already have an account
              </Link>
            </div>
            <ul className="mt-8 flex flex-col items-center justify-center gap-2 text-sm text-white/70 sm:flex-row sm:gap-6">
              {['Fixed or percentage rules', 'Pause any time', 'Downloadable statements'].map((point, i) => (
                <li key={point} style={after(500 + i * 220)} className="play play-pop flex items-center gap-2">
                  <Check className="size-4 text-primary-300" aria-hidden /> {point}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className={`${wrap} grid gap-10 py-12 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]`}>
          <div>
            <Logo />
            <p className="mt-3 max-w-[32ch] text-sm leading-6 text-muted">Decide once where your salary goes, and let every payday follow the plan.</p>
          </div>
          <nav aria-label="Product">
            <p className="text-sm font-semibold text-ink">Product</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
              <li><a href="#how" className="hover:text-ink">How it works</a></li>
              <li><a href="#features" className="hover:text-ink">Features</a></li>
              <li><a href="#faq" className="hover:text-ink">Questions</a></li>
            </ul>
          </nav>
          <nav aria-label="Account">
            <p className="text-sm font-semibold text-ink">Account</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
              <li><Link to="/login" className="hover:text-ink">Log in</Link></li>
              <li><Link to="/signup" className="hover:text-ink">Create account</Link></li>
            </ul>
          </nav>
        </div>
        <p className={`${wrap} border-t border-line py-5 text-[13px] text-muted`}>© {new Date().getFullYear()} Paysplit</p>
      </footer>
    </div>
  )
}
