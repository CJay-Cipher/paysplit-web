import { screen } from '@testing-library/react'
import { renderWithProviders, stubFetch } from '@/test/render'
import { WalletFormModal } from './WalletFormModal'

describe('WalletFormModal', () => {
  afterEach(() => vi.unstubAllGlobals())

  const nameField = () => {
    stubFetch(200, [])
    renderWithProviders(<WalletFormModal open onOpenChange={() => {}} />)
    return screen.getByPlaceholderText('e.g. Emergency fund')
  }

  it('starts in the name field for someone with a mouse or keyboard', () => {
    expect(nameField()).toHaveFocus()
  })

  it('leaves the field alone on a touch screen, so the keyboard does not cover the form', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} }))
    expect(nameField()).not.toHaveFocus()
  })
})
