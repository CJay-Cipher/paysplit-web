import { Check, GraduationCap, Heart, House, UserRound } from 'lucide-react'
import { after, playInView } from './play'
import { SectionHeading } from './SectionHeading'

const float = 'shadow-[0_18px_34px_-18px_rgb(16_60_110/0.35)] ring-1 ring-black/5'

/* Small drawings of each step, with sample details. Decorative only. */
function VerifyArt() {
  return (
    <div className={`w-[230px] rounded-2xl bg-white p-4 ${float}`}>
      <p className="text-[11px] font-medium text-muted">BVN, NIN or passport</p>
      <p className="mt-1.5 rounded-xl border border-line px-3 py-2 text-sm font-semibold tracking-[0.18em] text-ink">
        <span className="play play-type inline-block">•••• •••• 482</span>
      </p>
      <div className="mt-3 flex items-center gap-2.5">
        <span className="relative grid size-10 place-items-center rounded-full bg-primary-50 text-action-ink ring-2 ring-primary-300 ring-offset-2">
          <span style={after(900)} className="play-scan absolute -inset-1 rounded-full border-2 border-primary-500 opacity-0" />
          <UserRound className="size-5" />
        </span>
        <span style={after(2300)} className="play play-pop inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-1 text-[11px] font-semibold text-success-ink">
          <Check className="size-3" strokeWidth={3} /> Identity verified
        </span>
      </div>
    </div>
  )
}

const places = [
  { name: 'Rent', kind: 'Wallet', colour: '#33a7f5', icon: House, offset: '-translate-x-3 -rotate-2' },
  { name: 'Mum', kind: 'Bank', colour: '#f08a24', icon: Heart, offset: 'translate-x-4 rotate-1' },
  { name: 'School fees', kind: 'Wallet', colour: '#a24fd6', icon: GraduationCap, offset: '-translate-x-1 -rotate-1' },
]

function PlacesArt() {
  return (
    <ul className="flex w-[220px] flex-col gap-2.5">
      {places.map(({ name, kind, colour, icon: Icon, offset }, i) => (
        <li key={name} style={after(i * 260)} className={`play ${i % 2 ? 'play-right' : 'play-left'} flex items-center gap-3 rounded-2xl bg-white p-2.5 pr-3 transition-transform duration-150 group-hover:translate-x-0 group-hover:rotate-0 ${offset} ${float}`}>
          <span className="grid size-9 place-items-center rounded-xl" style={{ backgroundColor: `${colour}1f`, color: colour }}>
            <Icon className="size-[18px]" />
          </span>
          <span className="flex-1 text-[13px] font-semibold text-ink">{name}</span>
          <span className="rounded-full bg-panel px-2 py-0.5 text-[11px] text-muted">{kind}</span>
        </li>
      ))}
    </ul>
  )
}

const moments = [
  { title: 'Salary lands', note: '₦850,000' },
  { title: 'Your rules run', note: 'In priority order' },
  { title: 'Everyone is paid', note: 'Wallets and people' },
]

function PaydayArt() {
  return (
    <ol className={`w-[230px] rounded-2xl bg-white p-4 ${float}`}>
      {moments.map((m, i) => (
        <li key={m.title} className="relative flex gap-3 pb-3.5 last:pb-0">
          {i < moments.length - 1 && <span style={after(i * 650 + 350)} className="play play-grow-y absolute left-[9px] top-5 h-full w-0.5 bg-primary-150" />}
          <span style={after(i * 650)} className="play play-pop relative mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-action text-white">
            <Check className="size-3" strokeWidth={3.5} />
          </span>
          <span style={after(i * 650 + 100)} className="play play-left">
            <span className="block text-[13px] font-semibold leading-5 text-ink">{m.title}</span>
            <span className="block text-[11px] text-muted">{m.note}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

const steps = [
  { art: VerifyArt, title: 'Verify who you are', body: 'Confirm your identity with your BVN, NIN or passport and a quick selfie. That opens your salary account.' },
  { art: PlacesArt, title: 'Choose where money goes', body: 'Create wallets for your goals and add the people or bank accounts you pay every month.' },
  { art: PaydayArt, title: 'Let payday do the rest', body: 'When your salary lands, your rules share it out in the order you set.' },
]

export function HowItWorks({ className }: { className: string }) {
  return (
    <section id="how" aria-labelledby="how-title" className={`${className} -scroll-mt-12 py-20 sm:py-28`}>
      <SectionHeading id="how-title" eyebrow="How it works" title="Three steps, then it runs itself" lead="Set it up once. Every payday after that looks after itself." />
      <ol className="mt-12 grid gap-5 md:grid-cols-3">
        {steps.map(({ art: Art, title, body }, i) => (
          <li key={title} ref={playInView} className="reveal group overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-card transition-[box-shadow,transform] duration-150 hover:-translate-y-1 hover:shadow-lift">
            <div aria-hidden className="grid h-52 select-none place-items-center border-b border-line bg-[radial-gradient(120%_90%_at_50%_0%,#e3f2fd_0%,#f8fbfe_70%)]">
              <Art />
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-action-ink">Step {i + 1}</p>
              <h3 className="mt-2 text-lg text-ink">{title}</h3>
              <p className="mt-2 text-[15px] leading-6 text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
