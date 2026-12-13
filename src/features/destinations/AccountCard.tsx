import { Copy } from 'lucide-react'
import { useToast } from '@/components/ui/toast-context'
import { formatDate } from '@/lib/format'
import type { Beneficiary } from './types'

/** Where a recipient's money goes: the account number large, the rest listed under it. */
export function AccountCard({ recipient: b }: { recipient: Beneficiary }) {
  const toast = useToast()
  // The API usually masks the number, and a copy of stars is no use to anyone.
  const full = b.accountNumber && /^\d+$/.test(b.accountNumber) ? b.accountNumber : null
  const rows: [string, string][] = [
    ['Account name', b.name],
    ['Bank name', b.bankName ?? '—'],
    ['Category', b.categoryName ?? '—'],
    ['Narration', b.narration ?? '—'],
    ['Next split', b.nextSplit ? formatDate(b.nextSplit) : '—'],
    ['Added', b.createdAt ? formatDate(b.createdAt) : '—'],
  ]

  const copy = async (number: string) => {
    try {
      await navigator.clipboard.writeText(number)
      toast.success('Account number copied.')
    } catch {
      toast.error("We couldn't copy that. Select the number and copy it manually.")
    }
  }

  return (
    <section aria-label="Account details" className="rounded-[1.25rem] border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">Account number</p>
          <p className="mt-1 break-all font-display text-2xl font-semibold tabular-nums tracking-tight text-ink">{b.accountNumber ?? '—'}</p>
        </div>
        {full && (
          <button type="button" aria-label="Copy account number" onClick={() => void copy(full)} className="grid size-10 shrink-0 place-items-center rounded-full text-ink hover:bg-gray-50">
            <Copy className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <dl className="mt-4 flex flex-col gap-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-muted">{label}</dt>
            <dd className="mt-0.5 break-words text-sm font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
