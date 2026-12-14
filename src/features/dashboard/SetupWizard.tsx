import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Banknote, PiggyBank, Plus, Split, Users, type LucideIcon } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/cn'
import { formatKobo } from '@/lib/money'
import { useAuth } from '@/features/auth/auth-context'
import { BeneficiaryFormModal } from '@/features/destinations/BeneficiaryFormModal'
import { WalletFormModal } from '@/features/destinations/WalletFormModal'
import { useBeneficiaryOptions, useWallets } from '@/features/destinations/api'
import { VerifyFirst } from '@/features/kyc/VerifyFirst'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { RuleFormModal } from '@/features/rules/RuleFormModal'
import { useIncome } from './api'
import { IncomeForm } from './IncomeForm'
import { SuccessMark } from './SuccessMark'

type StepKey = 'income' | 'wallets' | 'recipients' | 'rules'
const STEPS: { key: StepKey; label: string; icon: LucideIcon }[] = [
  { key: 'income', label: 'Income', icon: Banknote },
  { key: 'wallets', label: 'Wallets', icon: PiggyBank },
  { key: 'recipients', label: 'Recipients', icon: Users },
  { key: 'rules', label: 'Rules', icon: Split },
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
      title="Set up your splits"
      description="Four short steps to split every salary automatically."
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
  // the server refuses recipients and rules until identity is verified
  const locked = useIdentityLocked()

  return (
    <div className="flex flex-col gap-5">
      <ol className="grid grid-cols-4 pt-1" aria-label="Setup steps">
        {STEPS.map((s, i) => {
          const current = s.key === active
          const Icon = s.icon
          return (
            <li key={s.key} className="relative flex justify-center">
              {/* the line back to the step before, green once that one is done */}
              {i > 0 && <span aria-hidden className={cn('absolute right-1/2 top-[19px] h-0.5 w-full', done[STEPS[i - 1].key] ? 'bg-success-ink/70' : 'bg-gray-100')} />}
              <button type="button" onClick={() => setChosen(s.key)} aria-current={current ? 'step' : undefined} className="relative z-10 flex flex-col items-center gap-1.5 rounded-xl px-1 focus-visible:outline-2 focus-visible:outline-offset-2">
                <span
                  className={cn(
                    'grid size-10 place-items-center rounded-full transition-[background-color,box-shadow] duration-200',
                    // a finished step keeps its own icon, filled in; the ring shows where you are
                    done[s.key] ? 'bg-success-ink text-white' : current ? 'bg-action text-white' : 'border border-line bg-surface text-muted',
                    current && (done[s.key] ? 'ring-4 ring-success/30' : 'ring-4 ring-primary-100'),
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className={cn('whitespace-nowrap text-xs font-medium', current ? 'text-ink' : 'text-muted')}>
                  {s.label}
                  {done[s.key] && <span className="sr-only">, done</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {allDone && chosen === null ? (
        <div className="flex flex-col items-center gap-2 px-4 py-4 text-center">
          <SuccessMark />
          <h3 className="text-lg font-semibold text-ink">Your salary partitions are ready</h3>
          <p className="max-w-[40ch] text-sm text-muted">The next salary that lands will be split by your rules automatically.</p>
          <Button onClick={onClose} className="mt-3 w-full sm:w-auto">
            Go to dashboard
          </Button>
        </div>
      ) : (
        <>
          <div key={active} className="tab-enter min-h-[200px]">
            {active === 'income' && <IncomeStep onSaved={() => setChosen(null)} />}
            {active === 'wallets' && <WalletsStep />}
            {active === 'recipients' && (locked ? <Locked title="Add a recipient" action="add recipients" onClose={onClose} /> : <RecipientsStep />)}
            {active === 'rules' && (locked ? <Locked title="Create your first rule" action="create split rules" onClose={onClose} /> : <RulesStep canCreate={done.wallets || done.recipients} />)}
          </div>
          {/* stays in reach at the foot of the dialog while a long step scrolls behind it */}
          <div className="sticky -bottom-5 z-10 -mx-4 -mb-5 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 sm:-mx-6 sm:px-6">
            <Button variant="ghost" onClick={() => setChosen(STEPS[Math.max(0, index - 1)].key)} className={cn(index === 0 && 'invisible')}>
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

function Locked({ title, action, onClose }: { title: string; action: string; onClose: () => void }) {
  return (
    <>
      <h3 className="mb-4 text-base font-semibold text-ink sm:text-lg">{title}</h3>
      <VerifyFirst inline action={action} onClose={onClose} />
    </>
  )
}

function StepHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-base font-semibold text-ink sm:text-lg">{title}</h3>
      <p className="mt-1 text-[13px] leading-5 text-muted sm:text-sm">{children}</p>
    </div>
  )
}

/** A quiet box for a step with nothing in it yet (or that cannot be shown). */
function EmptyStep({ icon: Icon, message, children }: { icon: LucideIcon; message: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[1.25rem] bg-panel px-4 py-6 text-center">
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-surface text-action-ink shadow-card">
        <Icon className="size-5" />
      </span>
      <p className="max-w-[36ch] text-sm text-ink-soft">{message}</p>
      {children}
    </div>
  )
}

interface ListQuery<T> {
  data?: T[]
  isPending: boolean
  isError: boolean
  refetch: () => unknown
}

/** What a step has so far, with its way to add one: loading, failed, empty or listed. */
function Added<T extends { id: string }>({ query, icon, noun, addLabel, onAdd, children }: { query: ListQuery<T>; icon: LucideIcon; noun: string; addLabel: string; onAdd: () => void; children: (item: T) => ReactNode }) {
  if (query.isPending) return <p role="status" className="text-sm text-muted">Loading your {noun}s…</p>
  if (query.isError)
    return (
      <EmptyStep icon={icon} message={`We couldn't load your ${noun}s.`}>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </EmptyStep>
    )
  if (!query.data?.length)
    return (
      <EmptyStep icon={icon} message={`No ${noun}s yet.`}>
        <Button onClick={onAdd}>{addLabel}</Button>
      </EmptyStep>
    )
  return (
    <>
      <ul className="flex flex-col gap-2">
        {query.data.slice(0, 4).map((item) => (
          <li key={item.id} className="flex items-center gap-3 rounded-[1rem] border border-line px-3.5 py-2.5 text-sm">
            {children(item)}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onAdd} className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-[1rem] border border-dashed border-primary-300 text-sm font-medium text-action-ink hover:bg-primary-50">
        <Plus className="size-4" aria-hidden /> Add another {noun}
      </button>
    </>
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
      <Added query={wallets} icon={PiggyBank} noun="wallet" addLabel="Create wallet" onAdd={() => setOpen(true)}>
        {(w) => (
          <>
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-action-ink">
              <PiggyBank className="size-4" />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{w.name}</span>
            <span className="shrink-0 tabular-nums text-muted">{formatKobo(w.balance)}</span>
          </>
        )}
      </Added>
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
      <Added query={recipients} icon={Users} noun="recipient" addLabel="Add recipient" onAdd={() => setOpen(true)}>
        {(b) => {
          const [first, ...rest] = b.name.split(' ')
          return (
            <>
              <Avatar firstName={first} lastName={rest.at(-1)} className="size-9 text-xs" />
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{b.name}</span>
              <span className="max-w-[40%] shrink-0 truncate text-muted">{b.bankName}</span>
            </>
          )
        }}
      </Added>
      <BeneficiaryFormModal open={open} onOpenChange={setOpen} saveOnly />
    </>
  )
}

function RulesStep({ canCreate }: { canCreate: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <StepHeading title="Create your first rule">A rule says how much of each salary goes to a wallet or recipient, as a fixed amount or a percentage.</StepHeading>
      <EmptyStep icon={Split} message={canCreate ? 'Connect a share of your salary to a wallet or recipient.' : 'Add a wallet or a recipient first, then come back to connect it to a rule.'}>
        {canCreate && <Button onClick={() => setOpen(true)}>Create split rule</Button>}
      </EmptyStep>
      <RuleFormModal open={open} onOpenChange={setOpen} />
    </>
  )
}
