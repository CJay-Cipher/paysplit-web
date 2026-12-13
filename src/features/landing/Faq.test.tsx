import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Faq } from './Faq'

describe('Faq', () => {
  it('keeps only one answer open at a time', async () => {
    const user = userEvent.setup()
    render(<Faq className="" />)
    const first = screen.getByRole('button', { name: 'What do I need to open an account?' })
    const second = screen.getByRole('button', { name: 'When does the split happen?' })
    expect(first).toHaveAttribute('aria-expanded', 'true')

    await user.click(second)
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveAttribute('aria-expanded', 'false')

    await user.click(second)
    expect(second).toHaveAttribute('aria-expanded', 'false')
  })
})
