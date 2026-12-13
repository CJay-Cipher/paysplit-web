import { Check, GraduationCap, Heart, House, ShieldCheck, Wallet } from 'lucide-react'

// Sample payday. The shares add up to the salary: 450,000 sent out and 400,000 left.
const shares = [
  { name: 'Rent', rule: '30% to wallet', amount: '₦255,000', width: 30, colour: '#33a7f5', icon: House },
  { name: 'Emergency fund', rule: '10% to wallet', amount: '₦85,000', width: 10, colour: '#22a95a', icon: ShieldCheck },
  { name: 'School fees', rule: 'Fixed, to wallet', amount: '₦60,000', width: 7.06, colour: '#a24fd6', icon: GraduationCap },
  { name: 'Mum', rule: 'Fixed, bank transfer', amount: '₦50,000', width: 5.88, colour: '#f08a24', icon: Heart },
]

/** Milliseconds after load at which each row arrives, so the money is seen to leave one share at a time. */
const rowAt = (i: number) => 900 + i * 260

const popIn = 'animate-[pop_460ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]'

/** A picture of one payday being split, with sample figures. Decorative only, so it is hidden from screen readers. */
export function ProductPreview() {
  return (
    <div aria-hidden className="preview-in relative select-none text-ink">
      <div className="float relative">
        <div className="absolute -inset-6 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(51_167_245/0.35),transparent)] blur-2xl" />

        <div className="relative overflow-hidden rounded-[1.75rem] bg-white shadow-[0_50px_100px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/50">
          <div className="bg-[linear-gradient(180deg,#eef7fe_0%,#fff_100%)] px-5 pb-4 pt-5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-muted">Salary received · Dec 25</p>
              <span style={{ animationDelay: `${rowAt(shares.length)}ms` }} className={`${popIn} inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-1 text-[11px] font-semibold text-success-ink`}>
                <Check className="size-3" strokeWidth={3} /> Split complete
              </span>
            </div>
            <p className="mt-1 font-display text-[34px] font-bold leading-10 tracking-tight tabular-nums">₦850,000</p>

            <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-gray-100">
              {shares.map((s, i) => (
                <span key={s.name} className="grow-x h-full" style={{ width: `${s.width}%`, backgroundColor: s.colour, animationDelay: `${rowAt(i)}ms` }} />
              ))}
            </div>
          </div>

          <ul className="px-3 sm:px-4">
            {shares.map(({ name, rule, amount, colour, icon: Icon }, i) => (
              <li key={name} style={{ animationDelay: `${rowAt(i)}ms` }} className="hero-in flex items-center gap-3 border-t border-gray-100 px-2 py-2.5 first:border-t-0">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ backgroundColor: `${colour}1f`, color: colour }}>
                  <Icon className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{name}</span>
                  <span className="block truncate text-[11px] text-muted">{rule}</span>
                </span>
                <span className="text-[13px] font-semibold tabular-nums">{amount}</span>
                <span style={{ animationDelay: `${rowAt(i) + 320}ms` }} className={`${popIn} grid size-4 shrink-0 place-items-center rounded-full bg-success-ink text-white`}>
                  <Check className="size-2.5" strokeWidth={4} />
                </span>
              </li>
            ))}
          </ul>

          <div className="mx-3 mb-3 mt-1 flex items-center justify-between gap-3 rounded-2xl bg-primary-850 px-4 py-3 text-white sm:mx-4 sm:mb-4">
            <span className="flex items-center gap-2 text-[13px] text-white/75">
              <Wallet className="size-4" /> Stays in your account
            </span>
            <span className="font-display text-lg font-bold tabular-nums">₦400,000</span>
          </div>
        </div>
      </div>

      {/* two small cards that sit just off the edges, for depth */}
      <div style={{ animationDelay: `${rowAt(shares.length) + 150}ms` }} className="hero-in absolute -bottom-14 -left-8 hidden lg:block">
        <div className="float" style={{ animationDelay: '2.4s' }}>
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0d1622]/90 p-3 pr-4 text-white shadow-[0_24px_40px_-16px_rgb(0_0_0/0.8)] backdrop-blur-md">
            <span className="relative grid size-11 place-items-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="4">
                <circle cx="18" cy="18" r="16" stroke="rgb(255 255 255 / 0.15)" />
                <circle cx="18" cy="18" r="16" pathLength="100" stroke="#33a7f5" strokeLinecap="round" strokeDasharray="62 100" className="ring-in" style={{ animationDelay: '2.4s' }} />
              </svg>
              <span className="text-[11px] font-semibold">62%</span>
            </span>
            <span>
              <span className="block text-[13px] font-semibold">Rent goal</span>
              <span className="block text-[11px] text-white/65">₦372,000 of ₦600,000</span>
            </span>
          </div>
        </div>
      </div>

      <div style={{ animationDelay: '700ms' }} className="hero-in absolute -top-12 right-8 hidden lg:block">
        <div className="float" style={{ animationDelay: '1.9s' }}>
          <div className="flex items-center gap-2.5 rounded-2xl bg-white p-2.5 pr-4 shadow-[0_24px_40px_-16px_rgb(0_0_0/0.8)] ring-1 ring-black/5">
            <span className="relative grid size-9 place-items-center rounded-xl bg-primary-50 text-base font-bold text-action-ink">
              ₦<span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-success" />
            </span>
            <span>
              <span className="block text-[13px] font-semibold">Payday</span>
              <span className="block text-[11px] text-muted">Your salary just landed</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
