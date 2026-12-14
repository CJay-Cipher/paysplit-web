import { toTransaction, toTransactionDetail, toTransactionDetailResponse } from './normalize'

// Shapes copied from the live API.
describe('transaction details from the live API', () => {
  it('reads who was paid and where', () => {
    const d = toTransactionDetail({
      id: 't1',
      type: 'beneficiary_payout',
      title: 'Transfer to Ada Obi',
      direction: 'out',
      signedAmount: -5_000_000,
      destination: { type: 'beneficiary', id: 'b1', name: 'Ada Obi' },
      recipient: { name: 'Ada Obi', type: 'beneficiary', bankName: 'Access bank', maskedAccountNumber: '*****6789' },
    })
    expect(d).toMatchObject({ to: 'Ada Obi', toBank: 'Access bank', toAccount: '*****6789', from: 'Salary account' })
  })

  it('reads the payer of a salary', () => {
    const d = toTransactionDetail({ id: 't2', type: 'salary_credit', title: 'Transfer from Acme Ltd', direction: 'in', signedAmount: 100, recipient: { name: 'Salary Account', type: 'salary_account', bankName: null } })
    expect(d).toMatchObject({ to: 'Salary account', from: 'Acme Ltd', toBank: null })
  })
})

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
