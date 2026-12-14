import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { useToast } from '@/components/ui/toast-context'
import { ApiError, errorMessage } from '@/lib/api'
import { formatKobo, koboToNairaInput, nairaToKobo } from '@/lib/money'
import { useSalaryAccount } from '@/features/dashboard/api'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { VerifyFirst } from '@/features/kyc/VerifyFirst'
import { isTouch } from '@/lib/touch'
import { useMoveMoney } from './api'
import type { Wallet } from './types'

interface MoveMoneyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  wallet: Wallet
}

export function MoveMoneyModal({ open, onOpenChange, wallet }: MoveMoneyModalProps) {
  const locked = useIdentityLocked()
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size={locked ? 'sm' : 'md'}
      align="left"
      title="Move to Salary Account"
      description={locked ? undefined : `Move money from ${wallet.name} back to your own salary account.`}
    >
      {open && (locked ? <VerifyFirst action="move money" onClose={() => onOpenChange(false)} /> : <MoveForm wallet={wallet} onClose={() => onOpenChange(false)} />)}
    </Modal>
  )
}

function MoveForm({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
  const toast = useToast()
  const move = useMoveMoney(wallet.id)
  const [amount, setAmount] = useState('')
  const account = useSalaryAccount()
  const [touched, setTouched] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  // Moving reloads the wallet before the dialog closes, so keep the balance the move was made from.
  const [heldBalance, setHeldBalance] = useState<number | null>(null)
  const balance = heldBalance ?? wallet.balance

  const kobo = nairaToKobo(amount)
  const error =
    kobo === null || kobo <= 0 ? 'Enter an amount greater than ₦0' : kobo > balance ? `You can move at most ${formatKobo(balance)}` : undefined

  const review = () => {
    setTouched(true)
    if (error || kobo === null) return
    setFormError(null)
    setReviewing(true)
  }

  const submit = async () => {
    if (error || kobo === null) return
    setFormError(null)
    setHeldBalance(balance)
    try {
      await move.mutateAsync(kobo)
      toast.success(`${formatKobo(kobo)} moved to your salary account.`)
      onClose()
    } catch (e) {
      setHeldBalance(null)
      setReviewing(false)
      setFormError(e instanceof ApiError && e.code === 'INSUFFICIENT_BALANCE' ? 'This wallet does not have enough balance for that amount.' : errorMessage(e))
    }
  }

  if (reviewing && kobo !== null) {
    const to = account.data?.status === 'active' ? [account.data.bankName, account.data.maskedAccountNumber ?? account.data.accountNumber].filter(Boolean).join(' · ') : null
    return (
      <div className="flex flex-col gap-4">
        <dl className="divide-y divide-line rounded-[1rem] border border-line text-sm">
          {[
            ['From', wallet.name],
            ['To', to ? `Salary account, ${to}` : 'Your salary account'],
            ['Amount', formatKobo(kobo)],
            ['Fees', 'None. This is a move between your own accounts.'],
            ['Wallet balance after', formatKobo(balance - kobo)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="text-right font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[13px] text-muted">Please check the details. The money is added to your salary account straight away.</p>
        <FormError message={formError} />
        <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" size="lg" onClick={() => setReviewing(false)} disabled={move.isPending}>
            Back
          </Button>
          <Button size="lg" loading={move.isPending} onClick={() => void submit()}>
            Confirm move
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        review()
      }}
    >
      <div className="rounded-control bg-panel px-4 py-3">
        <p className="text-[13px] text-muted">Available in wallet</p>
        <p className="text-lg font-semibold">{formatKobo(balance)}</p>
      </div>
      <FormError message={formError} />
      <Field label="Amount" error={touched ? error : undefined}>
        <MoneyInput value={amount} onValueChange={setAmount} autoFocus={!isTouch()} />
      </Field>
      {balance > 0 && (
        <button type="button" className="self-start text-sm font-medium text-action-ink hover:underline" onClick={() => setAmount(koboToNairaInput(balance))}>
          Move everything
        </button>
      )}
      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg" disabled={balance <= 0}>
          Review
        </Button>
      </div>
    </form>
  )
}
