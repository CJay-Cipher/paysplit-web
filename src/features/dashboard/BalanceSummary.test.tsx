import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UseQueryResult } from '@tanstack/react-query'
import { renderWithProviders } from '@/test/render'
import { BalanceSummary } from './BalanceSummary'
import type { SalaryAccount } from './types'

const account: SalaryAccount = {
  status: 'active',
  accountNumber: '1234567890',
  maskedAccountNumber: '******7890',
  bankName: 'Sample Bank',
  accountName: 'Ada Demo',
  balance: 45_000_000,
  actionRequired: null,
}

function show(data: SalaryAccount) {
  const query = { data, isPending: false, isError: false } as UseQueryResult<SalaryAccount>
  return renderWithProviders(<BalanceSummary query={query} onAccountDetails={() => {}} onRunSplit={() => {}} onSimulate={() => {}} />)
}

beforeEach(() => localStorage.clear())

describe('BalanceSummary', () => {
  it('shows the masked number but copies the full one', async () => {
    const user = userEvent.setup()
    show(account)
    expect(screen.getByText('Sample Bank · ******7890')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copy account number' }))
    expect(await navigator.clipboard.readText()).toBe('1234567890')
    expect(screen.getByText('Account number copied.')).toBeInTheDocument()
  })

  it('offers no copy while the account is being set up, or when only a masked number is known', () => {
    const { unmount } = show({ ...account, status: 'pending' })
    expect(screen.getByText('Your salary account is being set up')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy account number' })).not.toBeInTheDocument()
    unmount()

    show({ ...account, accountNumber: null })
    expect(screen.queryByRole('button', { name: 'Copy account number' })).not.toBeInTheDocument()
  })

  it('hides the balance and remembers the choice', async () => {
    const user = userEvent.setup()
    show(account)
    expect(screen.getByText('₦450,000')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Hide balance' }))
    expect(screen.queryByText('₦450,000')).not.toBeInTheDocument()
    expect(screen.getByText('Balance hidden')).toBeInTheDocument()
    expect(localStorage.getItem('paysplit.hideBalance')).toBe('1')
  })
})
