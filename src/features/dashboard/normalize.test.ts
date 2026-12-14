import { toCashFlow, toCreditSplit, toIncome, toSalaryAccount, toSummary } from './normalize'

describe('dashboard normalizers', () => {
  it('reads the live summary shape', () => {
    const s = toSummary({
      firstName: 'Ada',
      splitAllocation: { amount: 5000000, activeRules: 2, percentOfSalary: 50 },
      wallets: { total: 120000, activeCount: 3, withTargetCount: 1 },
      nextSplitRun: { date: null, fundStatus: 'unavailable' },
      partition: { baselineSalary: 10000000, toWallets: 3000000, toBeneficiaries: 2000000, remaining: 5000000, remainingPercent: 50 },
      unreadNotifications: 4,
    })
    expect(s.allocation).toBe(5000000)
    expect(s.walletsTotal).toBe(120000)
    expect(s.fundStatus).toBe('unavailable')
    expect(s.partition.remainingPercent).toBe(50)
    expect(s.unreadNotifications).toBe(4)
  })

  it('reads the fund status the live API sends', () => {
    expect(toSummary({ nextSplitRun: { date: '2026-12-28', fundStatus: 'available' } }).fundStatus).toBe('funded')
  })

  it('tells whether a salary credit was split', () => {
    expect(toCreditSplit({ autoSplit: true, splitRun: { status: 'completed', skipped: [] } })).toBe('split')
    expect(toCreditSplit({ autoSplit: true, splitRun: { status: 'completed', skipped: [{}] } })).toBe('skipped')
    expect(toCreditSplit({ autoSplit: false, splitRun: null })).toBeNull()
    expect(toCreditSplit(undefined)).toBeNull()
  })

  it('survives an empty summary', () => {
    const s = toSummary({})
    expect(s.partition.baselineSalary).toBe(0)
    expect(s.nextSplitDate).toBeNull()
  })

  it('totals cash-flow buckets', () => {
    const c = toCashFlow({
      granularity: 'month',
      buckets: [
        { period: '2026-03', inflow: 100, toWallets: 40, toBeneficiaries: 10, movedBack: 0 },
        { period: '2026-04', inflow: 100, toWallets: 20, toBeneficiaries: 5, movedBack: 0 },
      ],
      monthOverMonth: { current: 25, previous: 50, changePercent: -50 },
    })
    expect(c.totalToWallets).toBe(60)
    expect(c.totalToBeneficiaries).toBe(15)
    expect(c.changePercent).toBe(-50)
  })

  it('reads income, or null when unset', () => {
    expect(toIncome({ income: null })).toBeNull()
    expect(toIncome({ income: { employerName: 'Acme', monthlyAmount: 50000000, paydayDay: 25 } })).toEqual({
      employerName: 'Acme',
      monthlyAmount: 50000000,
      paydayDay: 25,
    })
  })

  it('reads the salary account', () => {
    const a = toSalaryAccount({ status: 'active', accountNumber: '1234567890', bankName: 'Wema', balance: 500 })
    expect(a.status).toBe('active')
    expect(a.balance).toBe(500)
    expect(toSalaryAccount(null).status).toBe('unknown')
  })
})
