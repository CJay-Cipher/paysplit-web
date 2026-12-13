import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders, stubFetch } from '@/test/render'
import KycPage from './KycPage'

const notStarted = { kycStatus: 'not_started', steps: { profile: { completed: false }, identity: {}, liveness: {} } }
const profileDone = { kycStatus: 'in_progress', steps: { profile: { completed: true }, identity: {}, liveness: {} } }

afterEach(() => vi.unstubAllGlobals())

describe('KycPage', () => {
  it('offers a way out on every step, with nothing to go back to on the first', async () => {
    stubFetch(200, notStarted)
    renderWithProviders(<KycPage />)

    expect(await screen.findByRole('button', { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole('link', { name: /skip for now/i })).toHaveAttribute('href', '/dashboard')
  })

  it('goes back a step from the bar above the form', async () => {
    stubFetch(200, profileDone)
    renderWithProviders(<KycPage />)

    await userEvent.click(await screen.findByRole('button', { name: /previous/i }))

    expect(screen.getByRole('heading', { name: 'Profile basics' })).toBeInTheDocument()
  })

  it('makes uploading the main action when there is no camera', async () => {
    stubFetch(200, { ...profileDone, steps: { ...profileDone.steps, identity: { status: 'approved' } } })
    renderWithProviders(<KycPage />)

    expect(await screen.findByRole('button', { name: 'Upload a selfie' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /take shot/i })).not.toBeInTheDocument()
  })

  it('labels the phone field and ties its error to it', async () => {
    stubFetch(200, notStarted)
    renderWithProviders(<KycPage />)

    const phone = await screen.findByRole('textbox', { name: 'Mobile phone' })
    await userEvent.type(phone, '12')
    await userEvent.tab()

    expect(phone).toHaveAttribute('aria-invalid', 'true')
    expect(phone).toHaveAccessibleDescription(/valid Nigerian mobile number/)
  })
})
