import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Segmented } from './Tabs'

function Harness() {
  const [value, setValue] = useState<'all' | 'active'>('all')
  return (
    <Segmented
      label="Filter"
      value={value}
      onValueChange={setValue}
      items={[
        { value: 'all', label: 'All' },
        { value: 'active', label: 'Active' },
      ]}
    />
  )
}

describe('Segmented', () => {
  it('selects a tab on click and with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: 'Active' }))
    expect(screen.getByRole('tab', { name: 'Active' })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true')
  })

  it('keeps the sliding pill out of the accessibility tree', () => {
    render(<Harness />)
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.getByRole('tablist').querySelector('span[aria-hidden="true"]')).not.toBeNull()
  })
})
