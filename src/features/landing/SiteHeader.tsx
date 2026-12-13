import { useSyncExternalStore } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

const navLink =
  'rounded-full px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white focus-visible:outline-white group-data-[surface=page]:text-ink-soft group-data-[surface=page]:hover:bg-black/5 group-data-[surface=page]:hover:text-ink group-data-[surface=page]:focus-visible:outline-primary-700'
const action =
  'inline-flex h-10 items-center whitespace-nowrap rounded-full text-sm font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.97] max-[359px]:px-2.5 max-[359px]:text-[13px]'

/** What the header is sitting on: the very top, the dark hero, or the light page below it. */
type Surface = 'top' | 'hero' | 'page'

const onScroll = (notify: () => void) => {
  window.addEventListener('scroll', notify, { passive: true })
  window.addEventListener('resize', notify)
  return () => {
    window.removeEventListener('scroll', notify)
    window.removeEventListener('resize', notify)
  }
}
const surfaceNow = (): Surface => {
  if (window.scrollY <= 16) return 'top'
  // the hero is one screen tall, 600px at the least, and the header covers its last 64px
  return window.scrollY < Math.max(window.innerHeight, 600) - 64 ? 'hero' : 'page'
}

/** Stays on screen: clear at the top, then see-through glass, dark over the hero and light below it. */
export function SiteHeader() {
  const surface = useSyncExternalStore(onScroll, surfaceNow)
  const light = surface === 'page'
  return (
    <header
      data-surface={surface}
      className="site-header group fixed inset-x-0 top-0 z-40 border-b border-transparent text-white transition-[background-color,border-color,box-shadow,color] duration-200 data-[surface=hero]:border-white/10 data-[surface=hero]:bg-[#06080c]/45 data-[surface=hero]:backdrop-blur-xl data-[surface=hero]:backdrop-brightness-75 data-[surface=page]:border-black/5 data-[surface=page]:bg-white/70 data-[surface=page]:text-ink data-[surface=page]:shadow-[0_10px_30px_-22px_rgb(16_40_80/0.45)] data-[surface=page]:backdrop-blur-xl data-[surface=page]:backdrop-saturate-150"
    >
      <div className="hero-in mx-auto flex h-20 w-full max-w-[1200px] items-center justify-between gap-3 px-5 transition-[height] duration-200 group-data-[surface=hero]:h-16 group-data-[surface=page]:h-16 max-[359px]:gap-1.5 max-[359px]:px-3 sm:px-8">
        <Link to="/" aria-label="Paysplit home" className={`rounded-lg ${light ? '' : 'focus-visible:outline-white'}`}>
          <Logo dark={!light} />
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
        <div className="flex items-center gap-2 max-[359px]:gap-1.5">
          <Link
            to="/login"
            className={`${action} border border-white/20 bg-white/5 px-3.5 text-white hover:border-white/40 hover:bg-white/15 focus-visible:outline-white group-data-[surface=page]:border-black/10 group-data-[surface=page]:bg-white/60 group-data-[surface=page]:text-ink group-data-[surface=page]:hover:border-black/20 group-data-[surface=page]:hover:bg-white group-data-[surface=page]:focus-visible:outline-primary-700 sm:px-5`}
          >
            Log in
          </Link>
          <Link
            to="/signup"
            className={`${action} group/start gap-1.5 bg-action px-3.5 text-white shadow-[0_8px_22px_-8px_rgb(51_167_245/0.9)] ring-1 ring-inset ring-white/20 hover:bg-action-hover focus-visible:outline-white group-data-[surface=page]:focus-visible:outline-primary-700 sm:pl-5 sm:pr-4`}
          >
            Get started
            <ArrowRight className="hidden size-4 transition-transform group-hover/start:translate-x-0.5 sm:block" aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  )
}
