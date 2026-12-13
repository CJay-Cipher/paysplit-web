import { Suspense } from 'react'
import { render, screen } from '@testing-library/react'
import { preloadable } from './preloadable'

const load = () => Promise.resolve({ default: () => <p>the screen</p> })
const show = (node: React.ReactNode) => render(<Suspense fallback="waiting">{node}</Suspense>)

describe('preloadable', () => {
  it('shows a preloaded screen at once', async () => {
    const Screen = preloadable(load)
    await Screen.preload()
    show(<Screen />)
    expect(screen.getByText('the screen')).toBeInTheDocument()
  })

  it('still loads on demand when nothing was preloaded', async () => {
    const Screen = preloadable(load)
    show(<Screen />)
    expect(screen.getByText('waiting')).toBeInTheDocument()
    expect(await screen.findByText('the screen')).toBeInTheDocument()
  })
})
