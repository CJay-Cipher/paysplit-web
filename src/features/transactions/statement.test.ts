import { statementQuery, statementTotals } from './statement'
import type { Transaction } from './normalize'

const tx = (direction: 'in' | 'out', amount: number, status: string): Transaction => ({
  id: `${direction}${amount}${status}`,
  reference: null,
  title: 't',
  subtitle: null,
  amount,
  direction,
  status,
  createdAt: null,
  type: 'other',
  category: null,
})

describe('statementTotals', () => {
  it('counts successful rows only and reports the rest', () => {
    const t = statementTotals([tx('in', 600_000, 'success'), tx('out', 100_000, 'success'), tx('out', 50_000, 'failed'), tx('out', 20_000, 'pending'), tx('in', 5_000, 'reversed')])
    expect(t).toEqual({ moneyIn: 600_000, moneyOut: 100_000, counted: 2, notCounted: 3 })
  })
  it('is zero for an empty statement', () => {
    expect(statementTotals([])).toEqual({ moneyIn: 0, moneyOut: 0, counted: 0, notCounted: 0 })
  })
})

describe('statementQuery', () => {
  it('keeps only the filters that are set', () => {
    expect(statementQuery({ type: 'all', status: 'all', from: '2026-01-01' })).toBe('?from=2026-01-01')
    expect(statementQuery({})).toBe('')
    expect(statementQuery({ type: 'wallet', status: 'success', search: 'rent', from: '2026-01-01', to: '2026-02-01' })).toBe('?type=wallet&status=success&search=rent&from=2026-01-01&to=2026-02-01')
  })
})
