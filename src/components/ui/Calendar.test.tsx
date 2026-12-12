import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Calendar } from './Calendar'
import { DatePicker } from './DatePicker'

describe('Calendar', () => {
  it('shows the month of the selected day and marks it selected', () => {
    render(<Calendar value="2026-11-20" onSelect={() => {}} />)
    expect(screen.getByRole('grid', { name: 'November 2026' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: 'Friday 20 November 2026' })).toHaveAttribute('aria-selected', 'true')
  })

  it('reports the day that was clicked as yyyy-MM-dd', async () => {
    const onSelect = vi.fn()
    render(<Calendar value="2026-11-20" onSelect={onSelect} />)
    await userEvent.setup().click(screen.getByRole('gridcell', { name: 'Monday 16 November 2026' }))
    expect(onSelect).toHaveBeenCalledWith('2026-11-16')
  })

  it('does not select days outside min and max', async () => {
    const onSelect = vi.fn()
    render(<Calendar value="2026-11-20" min="2026-11-10" max="2026-11-25" onSelect={onSelect} />)
    const user = userEvent.setup()
    const early = screen.getByRole('gridcell', { name: 'Tuesday 3 November 2026' })
    expect(early).toHaveAttribute('aria-disabled', 'true')
    await user.click(early)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('moves focus with the arrow keys and across months with Page Down', async () => {
    render(<Calendar value="2026-11-20" onSelect={() => {}} />)
    const user = userEvent.setup()
    screen.getByRole('gridcell', { name: 'Friday 20 November 2026' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('gridcell', { name: 'Saturday 21 November 2026' })).toHaveFocus()
    await user.keyboard('{PageDown}')
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: 'Monday 21 December 2026' })).toHaveFocus()
  })
})

describe('DatePicker', () => {
  it('opens the calendar, picks a day and shows it on the button', async () => {
    const onChange = vi.fn()
    render(<DatePicker label="From" value="" onChange={onChange} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'From, Select date' }))
    await user.click(await screen.findByRole('gridcell', { name: /^\w+ 15 \w+ \d{4}$/ }))
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-15$/))
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('names the button after its label and the chosen date, and can clear it', async () => {
    const onChange = vi.fn()
    render(<DatePicker label="To" value="2026-11-20" onChange={onChange} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'To, 20 Nov 2026' }))
    await user.click(await screen.findByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenCalledWith('')
  })
})
