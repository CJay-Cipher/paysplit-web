import { clearToken, markWelcomed, setToken, wasWelcomed } from './session'

describe('welcome once per sign-in', () => {
  afterEach(() => clearToken())

  it('is remembered until the next sign-in or sign-out', () => {
    setToken('a', false)
    expect(wasWelcomed()).toBe(false)
    markWelcomed()
    expect(wasWelcomed()).toBe(true)
    setToken('b', false)
    expect(wasWelcomed()).toBe(false)
    markWelcomed()
    clearToken()
    expect(wasWelcomed()).toBe(false)
  })
})
