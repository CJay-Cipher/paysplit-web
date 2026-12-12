import { num, obj, str, type Raw } from '@/lib/loose'
import type { ActivityItem } from '@/features/destinations/types'

/**
 * Transactions come from one endpoint (`/transactions`) and carry `signedAmount`
 * (negative when money leaves). Field names are not in the OpenAPI file, so each is read
 * tolerantly; a wrong guess is a one-word change here.
 */
export type TransactionType = 'wallet' | 'beneficiary' | 'salary' | 'other'

export interface Transaction extends ActivityItem {
  type: TransactionType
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
  }
}
