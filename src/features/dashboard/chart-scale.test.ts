import { niceTicks } from './chart-scale'

describe('niceTicks', () => {
  it('uses round naira values', () => {
    // ₦3.8M (in kobo) -> 0, 1M, 2M, 3M, 4M
    expect(niceTicks(380_000_000)).toEqual([0, 100_000_000, 200_000_000, 300_000_000, 400_000_000])
  })
  it('handles small and empty data', () => {
    expect(niceTicks(0).length).toBeGreaterThan(1)
    expect(niceTicks(2_500)[0]).toBe(0)
  })
})
