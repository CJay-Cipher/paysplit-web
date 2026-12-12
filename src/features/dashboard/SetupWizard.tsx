import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, PartyPopper } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/cn'
import { formatKobo } from '@/lib/money'
import { useAuth } from '@/features/auth/auth-context'
import { BeneficiaryFormModal } from '@/features/destinations/BeneficiaryFormModal'
import { WalletFormModal } from '@/features/destinations/WalletFormModal'
import { useBeneficiaryOptions, useWallets } from '@/features/destinations/api'
import { RuleFormModal } from '@/features/rules/RuleFormModal'
import { useIncome } from './api'
import { IncomeForm } from './IncomeForm'

type StepKey = 'income' | 'wallets' | 'recipients' | 'rules'
const STEPS: { key: StepKey; label: string }[] = [
  { key: 'income', label: 'Income' },
  { key: 'wallets', label: 'Wallets' },
  { key: 'recipients', label: 'Recipients' },
  { key: 'rules', label: 'Rules' },
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SetupWizard({ open, onOpenChange }: Props) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      align="left"
      title="Configure your Salary Partitions"
      description="Four short steps: your pay, where money is saved, who gets paid, and the rules that connect them."
    >
      {open && <Wizard onClose={() => onOpenChange(false)} />}
    </Modal>
  )
}

function Wizard({ onClose }: { onClose: () => void }) {
  const { onboarding } = useAuth()
  const list = onboarding?.setupChecklist
  const done: Record<StepKey, boolean> = {
    income: Boolean(list?.salaryDateSet),
    wallets: Boolean(list?.hasWallet),
    recipients: Boolean(list?.hasBeneficiary),
    rules: Boolean(list?.hasSplitRule),
  }
  const firstOpen = STEPS.find((s) => !done[s.key])?.key ?? null
  // The step follows the user's progress unless they pick one themselves.
  const [chosen, setChosen] = useState<StepKey | null>(null)
  const active: StepKey = chosen ?? firstOpen ?? 'rules'
  const index = STEPS.findIndex((s) => s.key === active)
  const allDone = STEPS.every((s) => done[s.key])

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex items-center" aria-label="Setup steps">
        {STEPS.map((s, i) => {
          const current = s.key === active
          return (
            <li key={s.key} className={cn('flex items-center', i < STEPS.length - 1 && 'flex-1')}>
              <button
                type="button"
                onClick={() => setChosen(s.key)}
                aria-current={current ? 'step' : undefined}
                className="flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold',
                    done[s.key] ? 'bg-success-tint text-success-ink' : current ? 'bg-action text-white' : 'border border-line text-muted',
                  )}
                >
                  {done[s.key] ? <Check className="size-4" aria-hidden /> : i + 1}
                </span>
                <span className={cn('hidden text-sm font-medium sm:inline', current ? 'text-ink' : 'text-muted')}>{s.label}</span>
                <span className="sr-only">
                  {s.label}
                  {done[s.key] ? ', done' : ''}
                </span>
              </button>
              {i < STEPS.length - 1 && <span aria-hidden className={cn('mx-2 h-0.5 flex-1 rounded-full sm:mx-3', done[s.key] ? 'bg-success' : 'bg-gray-100')} />}
            </li>
          )
        })}
      </ol>
      <p className="text-[13px] text-muted sm:hidden" aria-hidden>
        Step {index + 1} of {STEPS.length}: {STEPS[index].label}
      </p>

      {allDone && chosen === null ? (
        <div className="flex flex-col items-center gap-3 rounded-[1rem] bg-success-tint px-6 py-10 text-center">
          <PartyPopper className="size-8 text-success-ink" aria-hidden />
          <h3 className="text-lg font-semibold text-ink">Your salary partitions are ready</h3>
          <p className="max-w-[40ch] text-sm text-ink-soft">The next salary that lands will be split by your rules automatically.</p>
          <Button onClick={onClose}>Go to dashboard</Button>
        </div>
      ) : (
        <>
          <div className="min-h-[220px]">
            {active === 'income' && <IncomeStep onSaved={() => setChosen(null)} />}
            {active === 'wallets' && <WalletsStep />}
            {active === 'recipients' && <RecipientsStep />}
            {active === 'rules' && <RulesStep canCreate={done.wallets || done.recipients} />}
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => setChosen(STEPS[Math.max(0, index - 1)].key)} disabled={index === 0}>
              <ArrowLeft className="size-4" aria-hidden /> Back
            </Button>
            {index < STEPS.length - 1 ? (
              <Button variant={done[active] ? 'primary' : 'outline'} onClick={() => setChosen(STEPS[index + 1].key)}>
                {done[active] ? 'Next' : 'Skip for now'} <ArrowRight className="size-4" aria-hidden />
              </Button>
            ) : (
              <Button variant={done[active] ? 'primary' : 'outline'} onClick={onClose}>
                {done[active] ? 'Finish' : "I'll do this later"}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function StepHeading({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </div>
  )
}

function IncomeStep({ onSaved }: { onSaved: () => void }) {
  const income = useIncome()
  return (
    <>
      <StepHeading title="Your salary">Rules are checked against this amount, so you can never allocate more than you earn.</StepHeading>
      {income.isPending ? (
        <p role="status" className="text-sm text-muted">Loading your details…</p>
      ) : (
        // Re-mount when saved details arrive so the form starts from them.
        <IncomeForm key={income.data ? 'saved' : 'empty'} income={income.data} submitLabel={income.data ? 'Update and continue' : 'Save and continue'} onSaved={onSaved} />
      )}
    </>
  )
}

function WalletsStep() {
  const wallets = useWallets()
  const [open, setOpen] = useState(false)
  return (
    <>
      <StepHeading title="Create a wallet">Wallets are pots such as rent, savings or travel. Part of every salary goes into them automatically.</StepHeading>
      {wallets.data && wallets.data.length > 0 && (
        <ul className="mb-4 divide-y divide-line rounded-[1rem] border border-line">
          {wallets.data.slice(0, 4).map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="truncate font-medium text-ink">{w.name}</span>
              <span className="tabular-nums text-muted">{formatKobo(w.balance)}</span>
            </li>
          ))}
        </ul>
      )}
      <Button variant={wallets.data?.length ? 'outline' : 'primary'} onClick={() => setOpen(true)}>
        {wallets.data?.length ? 'Add another wallet' : 'Create wallet'}
      </Button>
      <WalletFormModal open={open} onOpenChange={setOpen} saveOnly />
    </>
  )
}

function RecipientsStep() {
  const recipients = useBeneficiaryOptions()
  const [open, setOpen] = useState(false)
  return (
    <>
      <StepHeading title="Add a recipient">Send part of your salary straight to someone else's bank account, such as a landlord or family.</StepHeading>
      {recipients.data && recipients.data.length > 0 && (
        <ul className="mb-4 divide-y divide-line rounded-[1rem] border border-line">
          {recipients.data.slice(0, 4).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="truncate font-medium text-ink">{b.name}</span>
              <span className="truncate text-muted">{b.bankName}</span>
            </li>
          ))}
        </ul>
      )}
      <Button variant={recipients.data?.length ? 'outline' : 'primary'} onClick={() => setOpen(true)}>
        {recipients.data?.length ? 'Add another recipient' : 'Add recipient'}
      </Button>
      <BeneficiaryFormModal open={open} onOpenChange={setOpen} saveOnly />
    </>
  )
}

function RulesStep({ canCreate }: { canCreate: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <StepHeading title="Create your first rule">A rule says how much of each salary goes to a wallet or recipient, as a fixed amount or a percentage.</StepHeading>
      {canCreate ? (
        <Button onClick={() => setOpen(true)}>Create split rule</Button>
      ) : (
        <p className="rounded-[1rem] bg-panel p-4 text-sm text-ink-soft">Add a wallet or a recipient first, then come back to connect it to a rule.</p>
      )}
      <RuleFormModal open={open} onOpenChange={setOpen} />
    </>
  )
}
