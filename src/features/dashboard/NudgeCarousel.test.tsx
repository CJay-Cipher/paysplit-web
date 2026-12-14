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
  fireEvent.pointerMove(card(), { pointerType, buttons: 1, clientX: 200 + dx, clientY: 100 + dy })
  fireEvent.pointerUp(card(), { pointerType, clientX: 200 + dx, clientY: 100 + dy })
}

describe('NudgeCarousel', () => {
  it('stacks cards behind only when there is more than one message', () => {
    const { unmount } = renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    expect(card().parentElement!.childElementCount).toBeGreaterThan(1)
    unmount()

    const done = { ...onboarding, setupChecklist: { salaryDateSet: true, hasWallet: true, hasBeneficiary: true, hasSplitRule: true, completed: true } }
    renderWithProviders(<NudgeCarousel onboarding={done} unread={0} onOpenWizard={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Next step' })).not.toBeInTheDocument()
    expect(card().parentElement!.childElementCount).toBe(1)
  })

  it('moves with a finger swipe in either direction', () => {
    renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    const first = title()

    swipe('touch', -90)
    expect(title()).not.toBe(first)

    swipe('touch', 90)
    expect(title()).toBe(first)
  })

  it('ignores short moves and scrolling', () => {
    renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    const first = title()

    swipe('touch', -20)
    swipe('touch', -50, 120)

    expect(title()).toBe(first)
  })

  it('can be pulled with a mouse, without pressing what the drag started on', () => {
    renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    const first = title()

    swipe('mouse', -90)
    expect(title()).not.toBe(first)

    // the click the browser sends at the end of a mouse drag is swallowed; a keyboard press is not
    const next = screen.getByRole('button', { name: 'Next step' })
    expect(fireEvent.click(next, { detail: 1 })).toBe(false)
    const second = title()
    fireEvent.click(next, { detail: 0 })
    expect(title()).not.toBe(second)
  })

  it('leaves the card that was thrown off out of reach', () => {
    renderWithProviders(<NudgeCarousel onboarding={onboarding} unread={0} onOpenWizard={() => {}} />)
    const first = title()!

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }))

    // a copy is still in the air, but only the new card can be read or used
    expect(screen.getByText(first).closest('[inert]')).not.toBeNull()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })
})
