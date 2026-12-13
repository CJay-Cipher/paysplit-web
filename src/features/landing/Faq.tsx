import { Plus } from 'lucide-react'
import { SectionHeading } from './SectionHeading'

const questions = [
  {
    q: 'What do I need to open an account?',
    a: 'Your name and email to sign up. To get your salary account you then verify your identity with your BVN or NIN and a quick selfie. Only Nigerian identities can be verified for now.',
  },
  { q: 'When does the split happen?', a: 'When your salary reaches your salary account, your active rules run in the order you set. You can also run a split yourself.' },
  { q: "What if there isn't enough for every rule?", a: "Rules are paid in priority order. One that can't be paid in full is skipped, and your split history shows it." },
  { q: 'Can I change my rules later?', a: 'Yes. Edit, pause or delete a rule whenever you like. A paused rule stays saved but moves no money.' },
  { q: 'Can I take money out of a wallet?', a: "Yes. Move it back to your salary account from the wallet's page." },
]

export function Faq({ className }: { className: string }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${className} scroll-mt-4 py-20 sm:py-28`}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <SectionHeading id="faq-title" eyebrow="Questions" title="Good to know before you start" lead="Short answers about your account and your money." align="left" />
        <div className="flex flex-col gap-3">
          {questions.map(({ q, a }) => (
            <details key={q} className="reveal group rounded-2xl border border-line bg-surface shadow-card transition-colors open:border-primary-200">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl p-5 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-50 text-action-ink transition-transform duration-300 group-open:rotate-45">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="tab-enter px-5 pb-5 text-[15px] leading-6 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
