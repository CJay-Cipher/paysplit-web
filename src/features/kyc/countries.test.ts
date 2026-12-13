import { COUNTRIES, isValidPhone, nationalNumber } from './countries'

const by = (code: string) => COUNTRIES.find((c) => c.code === code)!

describe('phone numbers by country', () => {
  it('reads the same number however it is typed', () => {
    for (const typed of ['08034567890', '8034567890', '+234 803 456 7890']) {
      expect(nationalNumber(typed, '+234')).toBe('8034567890')
    }
  })

  it('applies each country’s own length', () => {
    expect(isValidPhone('024 123 4567', by('GH'))).toBe(true)
    expect(isValidPhone('201 555 0123', by('US'))).toBe(true)
    expect(isValidPhone('803 456 7890', by('GH'))).toBe(false)
    expect(isValidPhone('123', by('NG'))).toBe(false)
  })
})
