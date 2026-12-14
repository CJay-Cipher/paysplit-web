import { fireEvent, screen } from '@testing-library/react'
import type { Onboarding } from '@/features/auth/schemas'
import { renderWithProviders } from '@/test/render'
import { NudgeCarousel } from './NudgeCarousel'

const onboarding = {
  setupChecklist: { salaryDateSet: false, hasWallet: false, hasBeneficiary: true, hasSplitRule: true },
  progress: { kycCompleted: true },
} as Onboarding

const card = () => screen.getByRole('region', { name: 'Next steps' })
const title = () => screen.getByRole('heading').textContent

function swipe(pointerType: string, dx: number, dy = 0) {
  fireEvent.pointerDown(card(), { pointerType, clientX: 200, clientY: 100 })
  fireEvent.pointerMove(card(), { pointerType, clientX: 200 + dx, clientY: 100 + dy })
  fireEvent.pointerUp(card(), { pointerType, clientX: 200 + dx, clientY: 100 + dy })
}

describe('NudgeCarousel', () => {
  it('moves with a finger swipe in either direction', () => {
    renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    const first = title()

    swipe('touch', -90)
    expect(title()).not.toBe(first)

    swipe('touch', 90)
    expect(title()).toBe(first)
  })

  it('ignores short moves, scrolling and mouse drags', () => {
    renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    const first = title()

    swipe('touch', -20)
    swipe('touch', -50, 120)
    swipe('mouse', -90)

    expect(title()).toBe(first)
  })
})
