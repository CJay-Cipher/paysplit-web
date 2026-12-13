import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SiteHeader } from './SiteHeader'

const scrollTo = (y: number) =>
  act(() => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
    window.dispatchEvent(new Event('scroll'))
  })

describe('SiteHeader', () => {
  afterEach(() => scrollTo(0))

  it('is clear at the top, dark glass over the hero and light glass below it', () => {
    render(
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>,
    )
    const header = screen.getByRole('banner')
    expect(header).toHaveAttribute('data-surface', 'top')
    scrollTo(300)
    expect(header).toHaveAttribute('data-surface', 'hero')
    scrollTo(1200)
    expect(header).toHaveAttribute('data-surface', 'page')
    scrollTo(0)
    expect(header).toHaveAttribute('data-surface', 'top')
  })
})
