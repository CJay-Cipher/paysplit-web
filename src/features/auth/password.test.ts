import { setPasswordSchema } from './password'

describe('password rules', () => {
  it('accepts a strong password', () => {
    expect(setPasswordSchema.safeParse({ password: 'Str0ng!pass', confirmPassword: 'Str0ng!pass' }).success).toBe(true)
  })
  it.each(['sh0rt!A', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoDigits!!!', 'NoSpecial123A'])('rejects %s', (password) => {
    expect(setPasswordSchema.safeParse({ password, confirmPassword: password }).success).toBe(false)
  })
  it('requires matching confirmation', () => {
    expect(setPasswordSchema.safeParse({ password: 'Str0ng!pass', confirmPassword: 'other' }).success).toBe(false)
  })
})
