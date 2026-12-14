import { roleLabel, toAdminProfile } from './normalize'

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
