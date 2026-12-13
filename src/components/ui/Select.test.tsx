import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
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

const CATEGORIES = [
  { value: 'rent', label: 'Rent' },
  { value: 'savings', label: 'Savings' },
  { value: 'school', label: 'School fees', disabled: true },
  { value: 'travel', label: 'Travel' },
]

function CategoryPicker({ onPick, start = '' }: { onPick?: (value: string) => void; start?: string }) {
  const [value, setValue] = useState(start)
  return (
    <Select
      aria-label="Category"
      value={value}
      placeholder="Select category"
      options={CATEGORIES}
      onValueChange={(next) => {
        setValue(next)
        onPick?.(next)
      }}
    />
  )
}

describe('Select list', () => {
  const field = () => screen.getByRole('combobox', { name: 'Category', hidden: true })

  it('closes on a second press of the field, without changing the value', async () => {
    const onPick = vi.fn()
    // The page is inert under the open list, which user-event would otherwise refuse to click.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<CategoryPicker onPick={onPick} />)

    await user.click(field())
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.click(field())

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(field()).toHaveAttribute('aria-expanded', 'false')
    expect(onPick).not.toHaveBeenCalled()
  })

  it('stays open when the window resizes or loses focus, as on a phone', async () => {
    const user = userEvent.setup()
    render(<CategoryPicker />)

    await user.click(field())
    window.dispatchEvent(new Event('resize'))
    window.dispatchEvent(new Event('blur'))

    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('works from the keyboard, skipping disabled options', async () => {
    const onPick = vi.fn()
    const user = userEvent.setup()
    render(<CategoryPicker onPick={onPick} start="savings" />)

    field().focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('option', { name: 'Savings' })).toHaveFocus()
    await user.keyboard('{ArrowDown}{Enter}')

    expect(onPick).toHaveBeenCalledWith('travel')
    expect(field()).toHaveTextContent('Travel')
    expect(field()).toHaveFocus()
  })

  it('jumps to a typed label, and Escape closes the list before the dialog', async () => {
    const user = userEvent.setup()
    let open = true
    render(
      <Modal open onOpenChange={(next) => (open = next)} title="Add recipient">
        <CategoryPicker />
      </Modal>,
    )

    await user.click(field())
    await user.keyboard('tr')
    expect(screen.getByRole('option', { name: 'Travel' })).toHaveFocus()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(open).toBe(true)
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
