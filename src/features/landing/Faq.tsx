import { useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { SectionHeading } from './SectionHeading'

const questions = [
  {
    q: 'What do I need to open an account?',
    a: 'Your name and email to sign up. To get your salary account you then verify your identity and take a quick selfie. In Nigeria that is your BVN or NIN; in Ghana, Kenya, South Africa, the UK and the US it is a passport or driver’s licence.',
  },
  { q: 'When does the split happen?', a: 'When your salary reaches your salary account, your active rules run in the order you set. You can also run a split yourself.' },
  { q: "What if there isn't enough for every rule?", a: "Rules are paid in priority order. One that can't be paid in full is skipped, and your split history shows it." },
  { q: 'Can I change my rules later?', a: 'Yes. Edit, pause or delete a rule whenever you like. A paused rule stays saved but moves no money.' },
  { q: 'Can I take money out of a wallet?', a: "Yes. Move it back to your salary account from the wallet's page." },
]

export function Faq({ className }: { className: string }) {
  // one answer at a time: opening a question closes the one before it
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="faq" aria-labelledby="faq-title" className={`${className} -scroll-mt-12 py-20 sm:py-28`}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <SectionHeading id="faq-title" eyebrow="Questions" title="Good to know before you start" lead="Short answers about your account and your money." align="left" />
        <div className="flex flex-col gap-3">
          {questions.map(({ q, a }, i) => {
            const isOpen = open === i
            return (
              <div key={q} className={cn('reveal rounded-2xl border bg-surface transition-[border-color,box-shadow] duration-150', isOpen ? 'border-primary-200 shadow-lift' : 'border-line shadow-card')}>
                <h3>
                  <button
                    type="button"
                    id={`faq-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left text-[15px] font-semibold text-ink"
                  >
                    {q}
                    <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full transition-[transform,background-color,color] duration-150', isOpen ? 'rotate-45 bg-action text-white' : 'bg-primary-50 text-action-ink')}>
                      <Plus className="size-4" />
                    </span>
                  </button>
                </h3>
                {/* a grid row from 0fr to 1fr slides open to whatever height the answer is */}
                <div
                  id={`faq-a${i}`}
                  role="region"
                  aria-labelledby={`faq-q${i}`}
                  inert={!isOpen}
                  className={cn('grid transition-[grid-template-rows,opacity] duration-150 ease-out', isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}
                >
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 text-[15px] leading-6 text-muted">{a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
