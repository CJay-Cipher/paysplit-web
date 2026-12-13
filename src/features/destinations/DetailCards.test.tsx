import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/render'
import { AccountCard } from './AccountCard'
import { LinkedRuleCard } from './LinkedRuleCard'
import { toBeneficiary, toLinkedRule } from './normalize'

describe('LinkedRuleCard', () => {
  it('shows the value, when it changed, and a way to reconfigure it', () => {
    const rule = toLinkedRule({ id: 'r1', name: 'Rent savings', method: 'percentage', value: 20, status: 'active', updatedAt: '2026-11-21T10:00:00Z' })
    renderWithProviders(<LinkedRuleCard rule={rule} kind="wallet" destinationId="w1" />)
    expect(screen.getByText('20% of salary')).toBeInTheDocument()
    expect(screen.getByText(/Last modified: Nov 21, 2026/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reconfigure Rule' })).toHaveAttribute('href', '/split-rules?edit=r1')
  })

  it('offers to create one when there is none', () => {
    renderWithProviders(<LinkedRuleCard rule={null} kind="beneficiary" destinationId="b1" />)
    expect(screen.getByRole('link', { name: 'Create Rule' })).toHaveAttribute('href', '/split-rules?new=beneficiary&id=b1')
  })
})

describe('AccountCard', () => {
  it('offers a copy only when the whole number is there', () => {
    const { unmount } = renderWithProviders(<AccountCard recipient={toBeneficiary({ id: 'b1', accountName: 'Ngozi', maskedAccountNumber: '******4321' })} />)
    expect(screen.queryByRole('button', { name: 'Copy account number' })).not.toBeInTheDocument()
    unmount()

    renderWithProviders(<AccountCard recipient={toBeneficiary({ id: 'b2', accountName: 'Emeka', accountNumber: '0123456789' })} />)
    expect(screen.getByRole('button', { name: 'Copy account number' })).toBeInTheDocument()
  })
})
