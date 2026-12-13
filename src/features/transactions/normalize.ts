import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import type { ActivityItem } from '@/features/destinations/types'

/**
 * Transactions come from one endpoint (`/transactions`) and carry `signedAmount`
 * (negative when money leaves). Field names are not in the OpenAPI file, so each is read
 * tolerantly; a wrong guess is a one-word change here.
 */
export type TransactionType = 'wallet' | 'beneficiary' | 'salary' | 'other'

export interface Transaction extends ActivityItem {
  type: TransactionType
  /** The wallet's or beneficiary's category, when the API sends one */
  category: string | null
}

function typeOf(raw: Raw): TransactionType {
  const text = (str(raw, 'type', 'category', 'kind') ?? '').toLowerCase()
  if (text.includes('wallet')) return 'wallet'
  if (text.includes('benef')) return 'beneficiary'
  if (text.includes('salary') || text.includes('credit')) return 'salary'
  if (obj(raw, 'wallet')) return 'wallet'
  if (obj(raw, 'beneficiary')) return 'beneficiary'
  return 'other'
}

function categoryOf(...sources: (Raw | null)[]): string | null {
  for (const source of sources) {
    if (!source) continue
    const category = obj(source, 'category')
    const name = (category ? str(category, 'name') : null) ?? str(source, 'categoryName')
    if (name) return name
  }
  return null
}

export function toTransaction(raw: Raw): Transaction {
  const signed = num(raw, 'signedAmount')
  const amount = num(raw, 'amount', 'amountKobo') ?? 0
  const direction = (str(raw, 'direction') ?? '').toLowerCase()
  const outgoing = signed !== null ? signed < 0 : direction === 'out' || direction === 'debit'
  const wallet = obj(raw, 'wallet')
  const beneficiary = obj(raw, 'beneficiary')
  const type = typeOf(raw)
  const destination =
    (wallet ? str(wallet, 'name') : null) ??
    (beneficiary ? str(beneficiary, 'accountName', 'name') : null) ??
    str(raw, 'walletName', 'destinationName', 'recipientName', 'counterpartyName')
  return {
    id: str(raw, 'id') ?? crypto.randomUUID(),
    reference: str(raw, 'reference', 'settlementReference', 'ref'),
    title: str(raw, 'description', 'title', 'narration') ?? destination ?? (outgoing ? 'Money out' : 'Money in'),
    subtitle: destination,
    amount: Math.abs(signed ?? amount),
    direction: outgoing ? 'out' : 'in',
    status: (str(raw, 'status') ?? 'success').toLowerCase(),
    createdAt: str(raw, 'createdAt', 'timestamp', 'date'),
    type,
    category: categoryOf(raw, wallet, beneficiary),
  }
}

export interface TransactionDetail extends Transaction {
  /** Kobo, null when the API sends no fee */
  fee: number | null
  description: string | null
  from: string | null
  to: string | null
  toBank: string | null
  toAccount: string | null
  ruleName: string | null
  splitRunId: string | null
  failureReason: string | null
  completedAt: string | null
}

export function toTransactionDetail(raw: Raw): TransactionDetail {
  const base = toTransaction(raw)
  const wallet = obj(raw, 'wallet')
  const beneficiary = obj(raw, 'beneficiary')
  const rule = obj(raw, 'splitRule', 'rule')
  const bank = beneficiary ? obj(beneficiary, 'bank') : null
  return {
    ...base,
    fee: num(raw, 'fee', 'feeAmount'),
    description: str(raw, 'description', 'narration', 'title'),
    from: str(raw, 'sourceName', 'source', 'from', 'fromName') ?? (base.direction === 'in' ? str(raw, 'senderName') : 'Salary account'),
    to:
      str(raw, 'destinationName', 'to', 'toName', 'recipientName') ??
      (wallet ? str(wallet, 'name') : null) ??
      (beneficiary ? str(beneficiary, 'accountName', 'name') : null) ??
      (base.direction === 'in' ? 'Salary account' : null),
    toBank: str(raw, 'bankName', 'destinationBank') ?? (beneficiary ? (str(beneficiary, 'bankName') ?? (bank ? str(bank, 'name') : null)) : null),
    toAccount: str(raw, 'maskedAccountNumber', 'destinationAccount') ?? (beneficiary ? str(beneficiary, 'maskedAccountNumber', 'accountNumber') : null),
    ruleName: str(raw, 'ruleName') ?? (rule ? str(rule, 'name') : null),
    splitRunId: str(raw, 'splitRunId', 'runId'),
    failureReason: str(raw, 'failureReason', 'failureMessage', 'reason'),
    completedAt: str(raw, 'completedAt', 'settledAt'),
  }
}

/** The detail endpoint may wrap the transaction: `{ transaction: {...} }`. */
export function toTransactionDetailResponse(payload: unknown): TransactionDetail {
  const raw = isRaw(payload) ? (isRaw(payload.transaction) ? payload.transaction : isRaw(payload.data) ? payload.data : payload) : {}
  return toTransactionDetail(raw)
}
