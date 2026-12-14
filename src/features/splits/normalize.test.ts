import { readableReason, runOutcome, toSplitRun, toSplitRunDetail } from './normalize'

describe('split run normalizers', () => {
  it('reads a run row', () => {
    const r = toSplitRun({ id: 'r1', trigger: 'MANUAL', status: 'COMPLETED', totalAmount: 5000, rulesApplied: 2, rulesSkipped: 1 })
    expect(r).toMatchObject({ trigger: 'manual', status: 'completed', totalAmount: 5000, applied: 2, skipped: 1 })
  })

  it('reads detail with transactions and skipped rules', () => {
    const d = toSplitRunDetail({ id: 'r2', transactions: [{ id: 't1', signedAmount: -100 }], skippedRules: [{ ruleName: 'Rent', reason: 'INSUFFICIENT_BALANCE' }] })
    expect(d.transactions).toHaveLength(1)
    expect(d.applied).toBe(1)
    expect(d.skippedRules[0]).toEqual({ name: 'Rent', reason: 'INSUFFICIENT_BALANCE', requested: null, available: null })
    expect(readableReason(d.skippedRules[0].reason)).toBe('Insufficient funds')
  })

  // Shape copied from the live API.
  it('reads a run with halves of the total and a skipped list', () => {
    const run = { id: 'r4', trigger: 'auto', status: 'completed', toWallets: 37_000_000, toBeneficiaries: 5_000_000, skipped: [] }
    expect(toSplitRun(run)).toMatchObject({ trigger: 'scheduled', totalAmount: 42_000_000, applied: null, skipped: 0 })
    expect(toSplitRun({ ...run, toWallets: 0, toBeneficiaries: 0, skipped: [{}] })).toMatchObject({ totalAmount: 0, applied: 0, skipped: 1 })
  })

  it('survives an empty payload', () => {
    expect(toSplitRunDetail(undefined).transactions).toEqual([])
  })
})

describe('runOutcome', () => {
  it.each([
    [{ status: 'completed', applied: 3, skipped: 0 }, 'Successful'],
    [{ status: 'completed', applied: 2, skipped: 1 }, 'Partially completed'],
    [{ status: 'completed', applied: 0, skipped: 2 }, 'Failed'],
    [{ status: 'failed', applied: 0, skipped: 0 }, 'Failed'],
    [{ status: 'failed', applied: 1, skipped: 0 }, 'Partially completed'],
    [{ status: 'pending', applied: 1, skipped: 0 }, 'Pending'],
    [{ status: 'processing', applied: null, skipped: null }, 'Pending'],
    [{ status: 'completed', applied: null, skipped: null }, 'Successful'],
  ])('%j is %s', (run, label) => {
    expect(runOutcome(run).label).toBe(label)
  })

  it('reads requested and available amounts on a skipped rule', () => {
    const d = toSplitRunDetail({ id: 'r3', skippedRules: [{ ruleName: 'Rent', reason: 'INSUFFICIENT_BALANCE', requestedAmount: 20_000_000, availableAmount: 5_000_000 }] })
    expect(d.skippedRules[0]).toMatchObject({ requested: 20_000_000, available: 5_000_000 })
  })
})
