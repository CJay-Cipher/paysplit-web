import type { ReactNode } from 'react'
import { Check, Download, FileText, Percent, SendHorizontal, Target, History, type LucideIcon } from 'lucide-react'
import { after, playInView } from './play'
import { SectionHeading } from './SectionHeading'

interface TileProps {
  icon: LucideIcon
  title: string
  body: string
  className?: string
  /** A decorative drawing with sample figures. */
  children: ReactNode
}

function Tile({ icon: Icon, title, body, className = '', children }: TileProps) {
  return (
    <li ref={playInView} className={`reveal flex flex-col overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-card transition-[box-shadow,transform] duration-150 hover:-translate-y-1 hover:shadow-lift ${className}`}>
      <div className="p-6 sm:p-7">
        <span className="grid size-11 place-items-center rounded-2xl bg-primary-850 text-primary-300">
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="mt-5 text-xl text-ink">{title}</h3>
        <p className="mt-2 max-w-[46ch] text-[15px] leading-6 text-muted">{body}</p>
      </div>
      <div aria-hidden className="mt-auto select-none px-4 pb-4 sm:px-5 sm:pb-5">
        {children}
      </div>
    </li>
  )
}

const rules = [
  { name: 'Rent', value: '30%', colour: '#33a7f5' },
  { name: 'Emergency fund', value: '10%', colour: '#22a95a' },
  { name: 'School fees', value: '₦60,000', colour: '#a24fd6' },
  { name: 'Mum', value: '₦50,000', colour: '#f08a24' },
]

const goals = [
  { name: 'Rent', percent: 62, colour: '#33a7f5' },
  { name: 'Emergency', percent: 40, colour: '#22a95a' },
  { name: 'School', percent: 24, colour: '#a24fd6' },
]

const people = [
  { initials: 'MU', name: 'Mum', amount: '₦50,000', colour: '#f08a24' },
  { initials: 'LL', name: 'Landlord', amount: '₦120,000', colour: '#33a7f5' },
  { initials: 'SA', name: 'My other account', amount: '₦40,000', colour: '#22a95a' },
]

const ledger = [
  { name: 'Salary received', date: 'Dec 25', amount: '+₦850,000', tone: 'text-success-ink' },
  { name: 'Rent wallet', date: 'Dec 25', amount: '-₦255,000', tone: 'text-ink' },
  { name: 'Transfer to Mum', date: 'Dec 25', amount: '-₦50,000', tone: 'text-ink' },
]

export function Features({ className }: { className: string }) {
  return (
    <section id="features" aria-labelledby="features-title" className="-scroll-mt-12 border-y border-line bg-[linear-gradient(180deg,#fff_0%,#f4f9fd_100%)]">
      <div className={`${className} py-20 sm:py-28`}>
        <SectionHeading id="features-title" eyebrow="Features" title="Everything your salary needs, in one place" lead="Plan it, save it, send it and see where every naira went." />

        <ul className="mt-12 grid gap-5 lg:grid-cols-3">
          <Tile icon={Percent} title="Split rules" body="A fixed amount or a percentage for each destination, with a check that you never plan more than you earn." className="lg:col-span-2">
            <div className="rounded-2xl bg-panel p-4">
              <ul className="grid gap-2 sm:grid-cols-2">
                {rules.map((r, i) => (
                  <li key={r.name} style={after(i * 180)} className="play play-left flex items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/5">
                    <span className="text-[11px] font-semibold text-muted">#{i + 1}</span>
                    <span className="size-2 rounded-full" style={{ backgroundColor: r.colour }} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{r.name}</span>
                    <span style={after(i * 180 + 300)} className="play play-pop rounded-lg bg-primary-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-action-ink">{r.value}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">53% of salary planned</span>
                <span className="text-muted">₦400,000 still free</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-150">
                <div style={after(1100)} className="play play-grow-x h-full w-[53%] rounded-full bg-[linear-gradient(90deg,#5cb9f7,#0a7ac5)]" />
              </div>
            </div>
          </Tile>

          <Tile icon={Target} title="Wallets with targets" body="Separate pots for rent, savings or school fees, each showing how close it is to its goal.">
            <ul className="grid grid-cols-3 gap-2 rounded-2xl bg-panel p-4">
              {goals.map((g, i) => (
                <li key={g.name} className="flex flex-col items-center gap-2">
                  <span className="relative grid size-[68px] place-items-center">
                    <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="3.5">
                      <circle cx="18" cy="18" r="16" stroke="#e1e1e1" />
                      <circle cx="18" cy="18" r="16" pathLength="100" stroke={g.colour} strokeLinecap="round" strokeDasharray={`${g.percent} 100`} style={after(i * 300)} className="play play-ring" />
                    </svg>
                    <span style={after(i * 300 + 700)} className="play play-pop text-sm font-bold tabular-nums text-ink">{g.percent}%</span>
                  </span>
                  <span className="text-xs text-muted">{g.name}</span>
                </li>
              ))}
            </ul>
          </Tile>

          <Tile icon={SendHorizontal} title="People paid for you" body="Family, landlord or your other account receive their share without you doing a thing.">
            <ul className="flex flex-col gap-2 rounded-2xl bg-panel p-3">
              {people.map((p, i) => (
                <li key={p.name} style={after(i * 450)} className="play play-fly flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold text-ink" style={{ backgroundColor: `${p.colour}2b` }}>
                    {p.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{p.name}</span>
                    <span className="block text-[11px] tabular-nums text-muted">{p.amount}</span>
                  </span>
                  <span style={after(i * 450 + 600)} className="play play-stamp inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-0.5 text-[11px] font-semibold text-success-ink">
                    <Check className="size-3" strokeWidth={3} /> Sent
                  </span>
                </li>
              ))}
            </ul>
          </Tile>

          <Tile icon={History} title="A clear record" body="Every split and transfer in one list, with receipts and a statement you can download." className="lg:col-span-2">
            <div className="rounded-2xl bg-panel p-3">
              <ul className="overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
                {ledger.map((row, i) => (
                  <li key={row.name} style={after(i * 320)} className="play play-print flex items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-b-0">
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{row.name}</span>
                    <span className="hidden text-xs text-muted sm:inline">{row.date}</span>
                    <span className={`text-[13px] font-semibold tabular-nums ${row.tone}`}>{row.amount}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <span style={after(1100)} className="play play-pop inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink">
                  <FileText className="size-3.5" /> Receipt
                </span>
                <span style={after(1250)} className="play play-pop inline-flex items-center gap-1.5 rounded-lg bg-primary-850 px-3 py-1.5 text-xs font-medium text-white">
                  <Download style={after(1800)} className="play-bounce size-3.5" /> Statement
                </span>
              </div>
            </div>
          </Tile>
        </ul>
      </div>
    </section>
  )
}
