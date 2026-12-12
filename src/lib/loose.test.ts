import { num, obj, str } from './loose'

describe('loose readers', () => {
  it('returns the first candidate key that has a usable value', () => {
    expect(str({ b: 'x' }, 'a', 'b')).toBe('x')
    expect(num({ b: 5 }, 'a', 'b')).toBe(5)
  })
  it('accepts numeric strings but not junk', () => {
    expect(num({ a: '250' }, 'a')).toBe(250)
    expect(num({ a: 'abc' }, 'a')).toBeNull()
    expect(num({ a: '' }, 'a')).toBeNull()
  })
  it('keeps zero as a real number', () => {
    expect(num({ a: 0 }, 'a')).toBe(0)
  })
  it('reads nested objects only', () => {
    expect(obj({ a: { x: 1 } }, 'a')).toEqual({ x: 1 })
    expect(obj({ a: [1] }, 'a')).toBeNull()
  })
})
