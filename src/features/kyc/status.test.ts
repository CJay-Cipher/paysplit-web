import { failureText, isKycApproved, kycState, kycStatusInfo } from './status'

describe('failureText', () => {
  it('puts a server code into words', () => {
    expect(failureText('IDENTITY_NOT_FOUND')).toMatch(/could not find a record/)
    expect(failureText('NAME_MISMATCH')).toMatch(/name on your account/)
    expect(failureText('SOMETHING_NEW')).toMatch(/could not verify your details/)
  })

  it('keeps a sentence as it is', () => {
    expect(failureText('Your photo was too dark.')).toBe('Your photo was too dark.')
  })
})

describe('kycState', () => {
  it.each([
    ['approved', 'approved'],
    ['VERIFIED', 'approved'],
    ['pending', 'pending_review'],
    ['in_review', 'pending_review'],
    ['Pending review', 'pending_review'],
    ['failed', 'rejected'],
    ['rejected', 'rejected'],
    ['action_required', 'action_required'],
    ['reverification_required', 'reverify'],
    ['in_progress', 'in_progress'],
    ['not_started', 'not_started'],
    ['', 'not_started'],
    [undefined, 'not_started'],
    ['something_new', 'not_started'],
  ])('maps %s to %s', (input, expected) => {
    expect(kycState(input)).toBe(expected)
  })

  it('never calls a pending review approved', () => {
    expect(isKycApproved('pending')).toBe(false)
    expect(isKycApproved('in_review')).toBe(false)
    expect(isKycApproved('approved')).toBe(true)
  })

  it('gives every state a label and a next step', () => {
    for (const s of ['approved', 'pending', 'rejected', 'action_required', 'reverification', 'in_progress', 'x']) {
      const info = kycStatusInfo(s)
      expect(info.label.length).toBeGreaterThan(0)
      expect(info.next.length).toBeGreaterThan(10)
    }
  })
})
