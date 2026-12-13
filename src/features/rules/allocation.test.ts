import { allocationOf, allocationSegments, checkAllocation } from './allocation'
import { toRule } from './normalize'

const salary = 85_000_000 // ₦850,000

describe('allocationOf', () => {
  it('returns fixed values as they are', () => expect(allocationOf('fixed', 3_000_000, salary)).toBe(3_000_000))
  it('takes a percentage of the salary with integer maths', () => {
    expect(allocationOf('percentage', 20, salary)).toBe(17_000_000)
    expect(allocationOf('percentage', 12.5, salary)).toBe(10_625_000)
  })
  it('floors fractions of a kobo', () => expect(allocationOf('percentage', 33.33, 100)).toBe(33))
})

describe('allocationSegments', () => {
  const rule = (id: string, priority: number, method: string, value: number, extra: object = {}) => toRule({ id, name: id, priority, method, value, destinationName: id, ...extra })

  it('slices the salary by active rule, in the order they run', () => {
    const slices = allocationSegments([rule('b', 2, 'fixed', 17_000_000), rule('a', 1, 'percentage', 10), rule('off', 3, 'fixed', 5, { status: 'paused' })], salary)
    expect(slices.map((s) => [s.label, s.amount, s.share])).toEqual([
      ['a', 8_500_000, 10],
      ['b', 17_000_000, 20],
    ])
  })
  it('never draws past the whole salary', () => {
    const slices = allocationSegments([rule('a', 1, 'percentage', 80), rule('b', 2, 'percentage', 50), rule('c', 3, 'percentage', 10)], salary)
    expect(slices.map((s) => s.share)).toEqual([80, 20])
  })
  it('has nothing to draw without a salary', () => expect(allocationSegments([rule('a', 1, 'fixed', 100)], 0)).toEqual([]))
})

describe('checkAllocation', () => {
  it('accepts a rule that fits', () => {
    const r = checkAllocation({ baseline: salary, totalAllocated: 60_000_000, ownCurrent: 0, allocation: 10_000_000 })
    expect(r).toMatchObject({ ok: true, available: 25_000_000, remainingAfter: 15_000_000, exceedsBy: 0 })
  })
  it('accepts a rule that uses exactly what is left', () => {
    expect(checkAllocation({ baseline: salary, totalAllocated: 60_000_000, ownCurrent: 0, allocation: 25_000_000 }).ok).toBe(true)
  })
  it('rejects a rule that is one kobo too big and says by how much', () => {
    const r = checkAllocation({ baseline: salary, totalAllocated: 60_000_000, ownCurrent: 0, allocation: 25_000_001 })
    expect(r).toMatchObject({ ok: false, exceedsBy: 1 })
  })
  it('does not count the rule being edited twice', () => {
    // Already 70m allocated, of which 10m is this rule. Raising it to 25m fits (60m + 25m = 85m).
    expect(checkAllocation({ baseline: salary, totalAllocated: 70_000_000, ownCurrent: 10_000_000, allocation: 25_000_000 }).ok).toBe(true)
    expect(checkAllocation({ baseline: salary, totalAllocated: 70_000_000, ownCurrent: 10_000_000, allocation: 25_000_001 }).ok).toBe(false)
  })
})
