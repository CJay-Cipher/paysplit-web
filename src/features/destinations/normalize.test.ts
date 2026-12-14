import { categoryIcon } from './category-icon'
import { listOf, toActivity, toBeneficiary, toWallet } from './normalize'

describe('toWallet', () => {
  it('reads the usual fields and computes progress from balance and target', () => {
    const w = toWallet({ id: 'w1', name: 'Rent', balance: 25_000_00, targetAmount: 100_000_00, accentColor: 'green', category: { id: 'c1', name: 'Savings' } })
    expect(w).toMatchObject({ id: 'w1', name: 'Rent', balance: 2_500_000, target: 10_000_000, progress: 25, categoryName: 'Savings', accentHex: '#22A447' })
  })
  it('has no progress when there is no target', () => {
    const w = toWallet({ id: 'w1', name: 'Fun', balance: 100, targetAmount: null })
    expect(w.target).toBeNull()
    expect(w.progress).toBeNull()
  })
  it('never exceeds 100% progress', () => {
    expect(toWallet({ id: 'a', name: 'x', balance: 500, targetAmount: 100 }).progress).toBe(100)
  })
  it('survives an almost empty object', () => {
    expect(toWallet({ id: 'a' })).toMatchObject({ name: 'Untitled wallet', balance: 0, accent: 'blue' })
  })
})

describe('toBeneficiary', () => {
  it('normalises status and bank', () => {
    const b = toBeneficiary({ id: 'b1', accountName: 'Ali Dabbs', bank: { name: 'GTBank', code: '058' }, status: 'PAUSED' })
    expect(b).toMatchObject({ name: 'Ali Dabbs', bankName: 'GTBank', bankCode: '058', status: 'paused' })
  })
})

describe('toActivity', () => {
  it('treats allocations as money in and moves as money out', () => {
    expect(toActivity({ id: '1', type: 'allocation', amount: 500 }).direction).toBe('in')
    expect(toActivity({ id: '2', type: 'move_back', amount: 500 }).direction).toBe('out')
  })
  it('uses the sign of the amount when present', () => {
    expect(toActivity({ id: '3', amount: -300 })).toMatchObject({ direction: 'out', amount: 300 })
    expect(toActivity({ id: '4', signedAmount: -200 })).toMatchObject({ direction: 'out', amount: 200 })
  })
})

describe('activity category', () => {
  it('comes from the row, the wallet or the recipient', () => {
    expect(toActivity({ id: '1', categoryName: 'Rent' }).category).toBe('Rent')
    expect(toActivity({ id: '2', wallet: { category: { name: 'Savings' } } }).category).toBe('Savings')
    expect(toActivity({ id: '3', beneficiary: { categoryName: 'Family' } }).category).toBe('Family')
    expect(toActivity({ id: '4' }).category).toBeNull()
  })
})

describe('categoryIcon', () => {
  it('matches a category by word and falls back to a wallet', () => {
    expect(categoryIcon('Travel')).not.toBe(categoryIcon(null))
    expect(categoryIcon('Vacation')).toBe(categoryIcon('Travel'))
    expect(categoryIcon('Something else')).toBe(categoryIcon(null))
  })
})

describe('wallet totals from the live API', () => {
  it('reads them from stats', () => {
    expect(toWallet({ id: 'w1', stats: { totalAllocated: 40_000_000, totalMovedBack: 0 } })).toMatchObject({ totalAllocated: 40_000_000, totalMovedBack: 0 })
  })
})

describe('listOf', () => {
  it('accepts arrays and envelopes', () => {
    expect(listOf([{ id: 1 }])).toHaveLength(1)
    expect(listOf({ data: [{ id: 1 }, 'x'] })).toHaveLength(1)
    expect(listOf(null)).toEqual([])
  })
})
