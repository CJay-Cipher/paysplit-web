import { previewRun } from './preview'
import type { SplitRule } from './types'

const rule = (over: Partial<SplitRule>): SplitRule => ({
  id: 'r',
  name: 'Rule',
  priority: 1,
  destinationType: 'wallet',
  walletId: 'w',
  beneficiaryId: null,
  destinationName: 'Savings',
  destinationBank: null,
  method: 'fixed',
  value: 0,
  status: 'active',
  createdAt: '2026-01-01T00:00:00Z',
  allocatedThisMonth: null,
  ...over,
})

describe('previewRun', () => {
  it('runs rules in priority order against what is left', () => {
    const p = previewRun(
      [rule({ id: 'b', priority: 2, value: 20_000_000 }), rule({ id: 'a', priority: 1, method: 'percentage', value: 10 }), rule({ id: 'c', priority: 3, value: 30_000_000 })],
      60_000_000,
    )
    expect(p.rows.map((r) => [r.id, r.requested, r.runs])).toEqual([
      ['a', 6_000_000, true],
      ['b', 20_000_000, true],
      ['c', 30_000_000, true],
    ])
    expect(p.allocated).toBe(56_000_000)
    expect(p.remaining).toBe(4_000_000)
  })

  it('skips a rule it cannot pay in full and keeps going', () => {
    const p = previewRun([rule({ id: 'a', priority: 1, value: 50_000_000 }), rule({ id: 'b', priority: 2, value: 90_000_000 }), rule({ id: 'c', priority: 3, value: 5_000_000 })], 100_000_000)
    expect(p.rows.map((r) => r.runs)).toEqual([true, false, true])
    expect(p.remaining).toBe(45_000_000)
  })

  it('ignores paused rules and breaks priority ties by age', () => {
    const p = previewRun(
      [rule({ id: 'new', priority: 1, value: 10, createdAt: '2026-03-01T00:00:00Z' }), rule({ id: 'old', priority: 1, value: 10, createdAt: '2026-01-01T00:00:00Z' }), rule({ id: 'off', status: 'paused', value: 10 })],
      100,
    )
    expect(p.rows.map((r) => r.id)).toEqual(['old', 'new'])
  })

  it('never rounds past the balance', () => {
    const p = previewRun([rule({ id: 'a', method: 'percentage', value: 33.33 }), rule({ id: 'b', priority: 2, method: 'percentage', value: 66.67 })], 100_001)
    expect(p.allocated).toBeLessThanOrEqual(100_001)
    expect(p.rows[0].requested).toBe(33_330)
  })

  it('handles an empty account', () => {
    const p = previewRun([rule({ value: 100 })], 0)
    expect(p.rows[0].runs).toBe(false)
    expect(p.remaining).toBe(0)
  })
})
