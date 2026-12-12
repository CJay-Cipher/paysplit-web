import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { useToast } from '@/components/ui/toast-context'
import { ApiError, errorMessage } from '@/lib/api'
import { formatKobo, koboToNairaInput, nairaToKobo } from '@/lib/money'
import { useMoveMoney } from './api'
import type { Wallet } from './types'

interface MoveMoneyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  wallet: Wallet
}

export function MoveMoneyModal({ open, onOpenChange, wallet }: MoveMoneyModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      align="left"
      title="Move money back"
      description={`Send money from ${wallet.name} back to your salary account.`}
    >
      {open && <MoveForm wallet={wallet} onClose={() => onOpenChange(false)} />}
    </Modal>
  )
}

function MoveForm({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
  const toast = useToast()
  const move = useMoveMoney(wallet.id)
  const [amount, setAmount] = useState('')
  const [touched, setTouched] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const kobo = nairaToKobo(amount)
  const error =
    kobo === null || kobo <= 0 ? 'Enter an amount greater than ₦0' : kobo > wallet.balance ? `You can move at most ${formatKobo(wallet.balance)}` : undefined

  const submit = async () => {
    setTouched(true)
    if (error || kobo === null) return
    setFormError(null)
    try {
      await move.mutateAsync(kobo)
      toast.success(`${formatKobo(kobo)} moved to your salary account.`)
      onClose()
    } catch (e) {
      setFormError(e instanceof ApiError && e.code === 'INSUFFICIENT_BALANCE' ? 'This wallet does not have enough balance for that amount.' : errorMessage(e))
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <div className="rounded-control bg-panel px-4 py-3">
        <p className="text-[13px] text-muted">Available in wallet</p>
        <p className="text-lg font-semibold">{formatKobo(wallet.balance)}</p>
      </div>
      <FormError message={formError} />
      <Field label="Amount" error={touched ? error : undefined}>
        <MoneyInput value={amount} onValueChange={setAmount} autoFocus />
      </Field>
      {wallet.balance > 0 && (
        <button type="button" className="self-start text-sm font-medium text-action-ink hover:underline" onClick={() => setAmount(koboToNairaInput(wallet.balance))}>
          Move everything
        </button>
      )}
      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={move.isPending} disabled={wallet.balance <= 0}>
          Move money
        </Button>
      </div>
    </form>
  )
}
