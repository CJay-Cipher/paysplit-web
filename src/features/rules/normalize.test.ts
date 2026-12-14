import { toRule, toRuleFromResponse, toSummary } from './normalize'

describe('toRule', () => {
  it('reads a wallet rule with a nested wallet', () => {
    const r = toRule({ id: 'r1', name: 'Rent', priority: 2, destinationType: 'wallet', wallet: { id: 'w1', name: 'Rent 2026' }, method: 'percentage', value: 20, status: 'active' })
    expect(r).toMatchObject({ destinationType: 'wallet', walletId: 'w1', destinationName: 'Rent 2026', method: 'percentage', value: 20, priority: 2 })
  })
  it('reads a beneficiary rule with flat ids', () => {
    const r = toRule({ id: 'r2', destinationType: 'beneficiary', beneficiaryId: 'b1', destinationName: 'Ali Dabbs', method: 'fixed', value: 3_000_000, status: 'PAUSED' })
    expect(r).toMatchObject({ destinationType: 'beneficiary', beneficiaryId: 'b1', status: 'paused' })
  })
  // Shape copied from the live API. Without the ids, Edit lost its destination and a second rule could be added for it.
  it('reads the nested destination the server sends', () => {
    const wallet = toRule({ id: 'r4', destinationType: 'wallet', destination: { type: 'wallet', id: 'w9', name: 'Rent', label: 'Rent (wallet)' } })
    expect(wallet).toMatchObject({ walletId: 'w9', beneficiaryId: null, destinationName: 'Rent', destinationBank: null })

    const person = toRule({ id: 'r5', destination: { type: 'beneficiary', id: 'b9', name: 'Ada Obi', label: 'Ada Obi (Access bank)' } })
    expect(person).toMatchObject({ destinationType: 'beneficiary', walletId: null, beneficiaryId: 'b9', destinationName: 'Ada Obi', destinationBank: 'Access bank' })
  })
  it('unwraps the { rule, onboarding } create response', () => {
    expect(toRuleFromResponse({ rule: { id: 'r3', name: 'X' }, onboarding: {} }).id).toBe('r3')
  })
})

describe('toSummary', () => {
  it('defaults everything to zero when the account has no income yet', () => {
    expect(toSummary({})).toMatchObject({ baselineSalary: 0, totalAllocated: 0, overAllocated: false })
  })
  it('reads the documented fields', () => {
    expect(toSummary({ baselineSalary: 100, totalAllocated: 72, allocatedPercent: 72, remainder: 28, remainderPercent: 28, activeRules: 3, toWallets: 50, toBeneficiaries: 22 })).toMatchObject({
      remainder: 28,
      toWallets: 50,
      activeRules: 3,
    })
  })
})
