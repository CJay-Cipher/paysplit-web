import { formatCompactKobo, formatKobo, nairaToKobo, parsePercent, percentOfKobo } from './money'

describe('money', () => {
  it('parses naira strings to integer kobo without float error', () => {
    expect(nairaToKobo('850,000')).toBe(85_000_000)
    expect(nairaToKobo('0.1')).toBe(10)
    expect(nairaToKobo('19.99')).toBe(1999)
  })
  it('rejects more than 2 decimals and junk', () => {
    expect(nairaToKobo('1.234')).toBeNull()
    expect(nairaToKobo('abc')).toBeNull()
  })
  it('formats kobo as naira', () => {
    expect(formatKobo(85_000_000)).toContain('850,000')
  })
  it('parses percentages up to 2 decimals within 0-100', () => {
    expect(parsePercent('12.5')).toBe(12.5)
    expect(parsePercent('101')).toBeNull()
    expect(parsePercent('1.005')).toBeNull()
  })
  it('takes a percentage of kobo using integer maths', () => {
    expect(percentOfKobo(85_000_000, 12.5)).toBe(10_625_000)
  })

  it('formats compact axis labels', () => {
    expect(formatCompactKobo(0)).toBe('₦0')
    expect(formatCompactKobo(99_900)).toBe('₦999')
    expect(formatCompactKobo(450_000)).toBe('₦4.5K')
    expect(formatCompactKobo(250_000_000)).toBe('₦2.5M')
  })
})
