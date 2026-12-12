import { readableReason, toSplitRun, toSplitRunDetail } from './normalize'

describe('split run normalizers', () => {
  it('reads a run row', () => {
    const r = toSplitRun({ id: 'r1', trigger: 'MANUAL', status: 'COMPLETED', totalAmount: 5000, rulesApplied: 2, rulesSkipped: 1 })
    expect(r).toMatchObject({ trigger: 'manual', status: 'completed', totalAmount: 5000, applied: 2, skipped: 1 })
  })

  it('reads detail with transactions and skipped rules', () => {
    const d = toSplitRunDetail({ id: 'r2', transactions: [{ id: 't1', signedAmount: -100 }], skippedRules: [{ ruleName: 'Rent', reason: 'INSUFFICIENT_BALANCE' }] })
    expect(d.transactions).toHaveLength(1)
    expect(d.applied).toBe(1)
    expect(d.skippedRules[0]).toEqual({ name: 'Rent', reason: 'INSUFFICIENT_BALANCE' })
    expect(readableReason(d.skippedRules[0].reason)).toBe('Insufficient balance')
  })

  it('survives an empty payload', () => {
    expect(toSplitRunDetail(undefined).transactions).toEqual([])
  })
})
