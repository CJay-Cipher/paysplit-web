import { toTransaction, toTransactionDetailResponse } from './normalize'

describe('transaction normalizers', () => {
  it('uses signedAmount for direction and amount', () => {
    const out = toTransaction({ id: 't1', signedAmount: -250000, type: 'wallet', status: 'SUCCESS', description: 'Split to Rent' })
    expect(out).toMatchObject({ direction: 'out', amount: 250000, type: 'wallet', status: 'success', title: 'Split to Rent' })
    expect(toTransaction({ id: 't2', signedAmount: 500 }).direction).toBe('in')
  })

  it('falls back to the destination name for the title', () => {
    expect(toTransaction({ id: 't3', amount: 100, direction: 'out', beneficiary: { accountName: 'Ali Dabbs' } }).title).toBe('Ali Dabbs')
  })

  it('reads a wrapped detail response', () => {
    const d = toTransactionDetailResponse({ transaction: { id: 't4', signedAmount: -1000, status: 'failed', failureReason: 'Bank down', beneficiary: { accountName: 'Ali', bankName: 'GTBank', maskedAccountNumber: '******1234' }, splitRule: { name: '10% rent' } } })
    expect(d).toMatchObject({ failureReason: 'Bank down', to: 'Ali', toBank: 'GTBank', toAccount: '******1234', ruleName: '10% rent' })
  })

  it('survives garbage', () => {
    expect(toTransactionDetailResponse(null).amount).toBe(0)
  })
})
