import type { ReactNode } from 'react'
import { formatDateTime } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { cn } from '@/lib/cn'
import type { SalaryPaymentDetail } from './types'

interface Props {
  payment: SalaryPaymentDetail
  person?: ReactNode
  /** How a reference is drawn: with a copy button on screen, plain on a receipt */
  reference?: (value: string, label: string) => ReactNode
  className?: string
}

/** The facts of a salary payment. Rows the API has nothing for are left out. */
export function PaymentRows({ payment, person, reference = (value) => value, className }: Props) {
  const account = [payment.bankName, payment.accountNumber].filter(Boolean).join(' · ')
  const rows: [string, ReactNode][] = [
    ['Employee', person ?? payment.name],
    ['Email', payment.email],
    ['Pay ID', payment.reference && reference(payment.reference, 'Copy pay ID')],
    ['Provider reference', payment.providerReference && reference(payment.providerReference, 'Copy provider reference')],
    ['From', payment.sender],
    ['Narration', payment.narration],
    ['Salary account', account || null],
    ['Fee', payment.fee !== null ? formatKobo(payment.fee) : null],
    ['Date', formatDateTime(payment.createdAt)],
    ['Confirmed', payment.completedAt ? formatDateTime(payment.completedAt) : null],
    ['Reason', payment.failureReason],
  ]
  return (
    <dl className={cn('text-sm', className)}>
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-0.5 py-2.5">
              <dt className="text-muted print:text-gray-700">{label}</dt>
              <dd className="ml-auto min-w-0 break-words text-right font-medium text-ink">{value}</dd>
            </div>
          ),
      )}
    </dl>
  )
}
