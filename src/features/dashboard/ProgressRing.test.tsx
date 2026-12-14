import { act, render, screen } from '@testing-library/react'
import { ProgressRing } from './ProgressRing'

const ring = () => screen.getByRole('progressbar', { name: 'Setup' })

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ProgressRing', () => {
  it('counts up to the value, giving assistive technology the real one at once', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.useFakeTimers()
    render(<ProgressRing percent={66} label="Setup" />)

    expect(ring()).toHaveAttribute('aria-valuenow', '66')
    expect(ring()).toHaveTextContent('0%')

    act(() => vi.advanceTimersByTime(2000))
    expect(ring()).toHaveTextContent('66%')
  })

  it('shows the value straight away when less motion is asked for', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    render(<ProgressRing percent={66} label="Setup" />)
    expect(ring()).toHaveTextContent('66%')
  })
})
