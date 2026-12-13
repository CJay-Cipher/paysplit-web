import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Modal } from './Modal'
import { SearchSelect } from './SearchSelect'
import { Select } from './Select'

const BANKS = [
  { value: '1', label: 'Access Bank' },
  { value: '2', label: 'Ecobank' },
  { value: '3', label: 'Zenith Bank' },
]

function Picker() {
  const [value, setValue] = useState('')
  return <SearchSelect value={value} onValueChange={setValue} options={BANKS} aria-describedby="bank" />
}

describe('Select', () => {
  it('goes back to the placeholder when the value is cleared', () => {
    const { rerender } = render(<Select aria-label="Wallet" value="1" onValueChange={() => {}} options={BANKS} placeholder="Select wallet" />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Access Bank')
    rerender(<Select aria-label="Wallet" value="" onValueChange={() => {}} options={BANKS} placeholder="Select wallet" />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Select wallet')
  })

  it('shows the placeholder, not an empty box, while the chosen option is still loading', () => {
    render(<Select aria-label="Category" value="c1" onValueChange={() => {}} options={[]} placeholder="Loading…" />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Loading…')
  })
})

describe('SearchSelect', () => {
  it('starts a new search when typing over a finished choice', async () => {
    const user = userEvent.setup()
    render(<Picker />)
    const box = screen.getByRole('combobox')
    await user.click(box)
    await user.keyboard('zen{Enter}')
    expect(box).toHaveValue('Zenith Bank')
    await user.keyboard('eco')
    expect(box).toHaveValue('eco')
    expect(screen.getByRole('option')).toHaveTextContent('Ecobank')
  })

  it('forgets the old search text after losing focus', async () => {
    const user = userEvent.setup()
    render(<Picker />)
    await user.click(screen.getByRole('combobox'))
    await user.keyboard('zzz')
    expect(screen.getByRole('status')).toHaveTextContent('No matches')
    await user.tab()
    await user.click(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option')).toHaveLength(3)
  })

  it('closes only its list on the first Escape inside a dialog', async () => {
    const user = userEvent.setup()
    let open = true
    render(
      <Modal open onOpenChange={(next) => (open = next)} title="Add recipient">
        <Picker />
      </Modal>,
    )
    const box = screen.getByRole('combobox')
    await user.click(box)
    await user.keyboard('{Escape}')
    expect(box).toHaveAttribute('aria-expanded', 'false')
    expect(open).toBe(true)
    await user.keyboard('{Escape}')
    expect(open).toBe(false)
  })
})
