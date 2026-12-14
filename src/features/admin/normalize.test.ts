import { maskAccount, maskId, maskPhone, roleLabel, toAdminProfile, toAdminTransaction, toAdminUser, toOverview, toPaged, toSalaryPayment, toSalaryPaymentDetail, toVerification } from './normalize'

describe('admin profile', () => {
  it('reads a flat or a wrapped profile', () => {
    expect(toAdminProfile({ firstName: 'Marcus', phone: '+234800' })).toMatchObject({ firstName: 'Marcus', phoneNumber: '+234800', accountId: null })
    expect(toAdminProfile({ user: { firstName: 'Ada' }, accountId: 'A-1', security: { passwordLastUpdated: '2026-01-02' } })).toMatchObject({
      firstName: 'Ada',
      accountId: 'A-1',
      passwordLastUpdated: '2026-01-02',
    })
    expect(toAdminProfile(null)).toMatchObject({ firstName: '', email: '' })
  })

  it('words the role for people', () => {
    expect(roleLabel('super_admin')).toBe('Super Admin')
    expect(roleLabel(null)).toBe('Admin')
  })
})

describe('admin lists', () => {
  it('reads a page envelope, and fills in the numbers one leaves out', () => {
    const asked = { page: 2, limit: 5 }
    expect(toPaged({ data: [{ reference: 'a' }], pagination: { total: 11, page: 2, limit: 5, pages: 3 } }, toSalaryPayment, asked).pagination).toEqual({ total: 11, page: 2, limit: 5, pages: 3 })
    expect(toPaged({ items: [{ reference: 'a' }], meta: { total: 11 } }, toSalaryPayment, asked).pagination).toEqual({ total: 11, page: 2, limit: 5, pages: 3 })
    expect(toPaged(null, toSalaryPayment, asked).items).toEqual([])
  })

  it('works the verification rate out from the counts, whatever form the API sends', () => {
    expect(toOverview({ totalUsers: 8, verifiedUsers: 5, verificationRate: 0.06 })).toMatchObject({ unverifiedUsers: 3, verificationRate: 63 })
    expect(toOverview({ users: { total: 4, verified: 1, unverified: 3 }, totalSalaryPaid: 500 })).toMatchObject({ totalUsers: 4, verificationRate: 25, salaryPaid: 500 })
    expect(toOverview({ verificationRate: 0.4 }).verificationRate).toBe(40)
  })

  it('only ever lists the last four digits of an account number', () => {
    expect(maskAccount('6123456373')).toBe('******6373')
    expect(maskAccount('******4321')).toBe('******4321')
    expect(maskAccount(null)).toBeNull()
  })
})

describe('admin users', () => {
  it('says why someone cannot be paid, when the API does not', () => {
    expect(toAdminUser({ id: 'u1', kycStatus: 'action_required' }).payIn).toEqual({ eligible: false, reason: 'Identity not verified yet', paidThisMonth: false })
    expect(toAdminUser({ id: 'u2', kycStatus: 'approved' }).payIn).toMatchObject({ eligible: false, reason: 'No active salary account yet' })
    expect(toAdminUser({ id: 'u3', kycStatus: 'approved', salaryAccount: { accountNumber: '6123456373', status: 'active' } }).payIn).toMatchObject({ eligible: true, reason: null })
  })

  it("takes the server's answer on eligibility and words its code", () => {
    const user = toAdminUser({ id: 'u4', kycStatus: 'approved', payIn: { eligible: false, reason: 'SALARY_ACCOUNT_NOT_PROVISIONED' }, countryCode: 'gh', kyc: { method: 'bvn + biometrics' } })
    expect(user.payIn.reason).toBe('Salary account not provisioned')
    // Reason codes keep their initials in capitals.
    expect(toAdminUser({ id: 'u5', payIn: { eligible: false, reason: 'KYC_NOT_APPROVED' } }).payIn.reason).toBe('KYC not approved')
    expect(user.country).toBe('Ghana')
    expect(user.kycMethod).toBe('BVN + Biometrics')
  })
})

describe('salary payment detail', () => {
  it('lists what the split moved and what it skipped', () => {
    const detail = toSalaryPaymentDetail({
      data: {
        reference: 'pay-1',
        amount: 85000000,
        status: 'SUCCESS',
        salaryAccount: { accountNumber: '6123456373', bankName: 'Sample Bank' },
        splitRun: { transactions: [{ id: 't', signedAmount: -100, walletName: 'Rent', status: 'success' }], skippedRules: [{ ruleName: 'Fees', reason: 'INSUFFICIENT_BALANCE', requestedAmount: 900 }] },
      },
    })
    expect(detail).toMatchObject({ reference: 'pay-1', status: 'success', accountNumber: '******6373', bankName: 'Sample Bank' })
    expect(detail.splits).toEqual([
      expect.objectContaining({ destination: 'Rent', allocated: 100, status: 'success' }),
      { name: 'Fees', destination: null, requested: 900, allocated: 0, status: 'skipped', reason: 'Insufficient balance' },
    ])
  })
})

describe('one user', () => {
  it('never shows an identity or phone number whole', () => {
    expect(maskPhone('+2348031231928')).toBe('+234 803 ••• 1928')
    expect(maskPhone('+234 803 ••• 1928')).toBe('+234 803 ••• 1928')
    expect(maskId('22212344821')).toBe('******4821')
    expect(maskId('******4821')).toBe('******4821')
    const v = toVerification({ data: { accountDetails: { accountNumber: '1029384756' }, bvn: '22212344821', phoneNumber: '08031231928', checklist: [{ type: 'BIOMETRIC_SELFIE', passed: true }] } })
    expect(v).toMatchObject({ accountNumber: '1029384756', idNumber: '******4821', phone: '0803 ••• 1928' })
    expect(v.checks).toEqual([{ label: 'Biometric selfie', status: 'approved', submittedAt: null, reviewedBy: null }])
  })

  it('reads a transaction with its provider reference', () => {
    const tx = toAdminTransaction({ transaction: { id: 't1', reference: 'PAY-1', signedAmount: -500, walletName: 'Rent' }, receipt: { providerReference: 'MNFY-1' } })
    expect(tx).toMatchObject({ reference: 'PAY-1', amount: 500, direction: 'out', providerReference: 'MNFY-1' })
  })
})
