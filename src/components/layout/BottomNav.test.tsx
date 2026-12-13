import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/render'
import { BottomNav } from './BottomNav'

describe('BottomNav', () => {
  it('links to every main page', () => {
    renderWithProviders(<BottomNav />)
    const names = screen.getAllByRole('link').map((link) => link.textContent)
    expect(names).toEqual(['Dashboard', 'Transactions', 'Destinations', 'Split Rules'])
  })
})
