import { toNotificationSettings, toProfile } from './normalize'

describe('settings normalizers', () => {
  it('reads the live profile shape', () => {
    const p = toProfile({
      user: { id: 'u1', email: 'a@b.co', firstName: 'Ada', lastName: 'Obi', phoneNumber: null, profileImageUrl: null, kycStatus: 'APPROVED', createdAt: '2026-01-01T00:00:00Z' },
      accountId: 'ACC1',
      memberSince: '2026-01-02T00:00:00Z',
      tier: 1,
      namesLocked: true,
      salaryAccount: { status: 'active', accountNumber: '123', balance: 5 },
      income: null,
      security: { passwordLastUpdated: '2026-02-02T00:00:00Z' },
    })
    expect(p).toMatchObject({ firstName: 'Ada', kycStatus: 'approved', namesLocked: true, tier: 1, income: null, memberSince: '2026-01-02T00:00:00Z' })
    expect(p.salaryAccount.status).toBe('active')
  })

  it('reads notification settings and defaults missing switches to on', () => {
    const s = toNotificationSettings({
      preferences: { email: { salaryReceived: false, splitCompleted: true }, push: {}, sms: {} },
      topics: { salaryReceived: 'Salary received' },
      deliveredChannels: ['email'],
    })
    expect(s.preferences.email.salaryReceived).toBe(false)
    expect(s.preferences.email.transferUpdates).toBe(true)
    expect(s.deliveredChannels).toEqual(['email'])
    expect(s.topics.salaryReceived).toBe('Salary received')
  })

  it('survives garbage', () => {
    expect(toProfile(undefined).firstName).toBe('')
    expect(toNotificationSettings(null).deliveredChannels).toEqual(['email'])
  })
})
