import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders, stubFetch } from '@/test/render'
import KycPage from './KycPage'

const notStarted = { kycStatus: 'not_started', steps: { profile: { completed: false }, identity: {}, liveness: {} } }
const profileDone = { kycStatus: 'in_progress', steps: { profile: { completed: true }, identity: {}, liveness: {} } }

const livingIn = (countryCode: string) => ({ ...profileDone, steps: { ...profileDone.steps, profile: { completed: true, countryCode } } })

/** Answers the status with the given body and accepts everything that is sent. */
function stubApi(status: unknown) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const body = url.endsWith('/kyc/status') ? status : init?.method && init.method !== 'GET' ? {} : null
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}
const sent = (fetch: ReturnType<typeof stubApi>, path: string) => fetch.mock.calls.find(([url]) => url.endsWith(path))?.[1]

afterEach(() => vi.unstubAllGlobals())

describe('KycPage', () => {
  it('offers a way out on every step, with nothing to go back to on the first', async () => {
    stubFetch(200, notStarted)
    renderWithProviders(<KycPage />)

    expect(await screen.findByRole('link', { name: /skip for now/i })).toHaveAttribute('href', '/dashboard')
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
  })

  it('goes back a step from the top of the form', async () => {
    stubFetch(200, profileDone)
    renderWithProviders(<KycPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Back' }))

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
    expect(phone).toHaveAccessibleDescription(/valid mobile number for Nigeria/)
  })

  it('takes the dial code and phone rule from the chosen country', async () => {
    const fetch = stubApi(notStarted)
    renderWithProviders(<KycPage />)

    await userEvent.click(await screen.findByRole('combobox', { name: 'Country' }))
    await userEvent.click(screen.getByRole('option', { name: 'Ghana' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Mobile phone' }), '024 123 4567')
    await userEvent.click(screen.getByRole('button', { name: /save and continue/i }))

    expect(screen.getByText('+233')).toBeInTheDocument()
    await waitFor(() => expect(sent(fetch, '/kyc/profile')).toBeDefined())
    expect(JSON.parse(sent(fetch, '/kyc/profile')!.body as string)).toEqual({ countryCode: 'GH', phoneNumber: '+233241234567' })
  })

  it('verifies someone outside Nigeria with photos of their document', async () => {
    const fetch = stubApi(livingIn('GH'))
    renderWithProviders(<KycPage />)

    expect(await screen.findByRole('radio', { name: /international id/i })).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: /submit document/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Add this photo to continue')
    expect(sent(fetch, '/kyc/identity/international')).toBeUndefined()

    await userEvent.click(screen.getByRole('tab', { name: "Driver's licence" }))
    await userEvent.upload(screen.getByTestId('file-Front of licence'), new File(['front'], 'front.jpg', { type: 'image/jpeg' }))
    await userEvent.upload(screen.getByTestId('file-Back of licence'), new File(['back'], 'back.png', { type: 'image/png' }))
    await userEvent.click(screen.getByRole('button', { name: /submit document/i }))

    await waitFor(() => expect(sent(fetch, '/kyc/identity/international')).toBeDefined())
    const form = sent(fetch, '/kyc/identity/international')!.body as FormData
    expect(form.get('documentType')).toBe('drivers_license')
    expect((form.get('front') as File).name).toBe('front.jpg')
    expect((form.get('back') as File).name).toBe('back.png')
  })

  it('drops the photo when the document type changes', async () => {
    stubApi(livingIn('GH'))
    renderWithProviders(<KycPage />)

    await userEvent.upload(await screen.findByTestId('file-Passport photo page'), new File(['p'], 'passport.jpg', { type: 'image/jpeg' }))
    expect(await screen.findByText('passport.jpg')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: "Driver's licence" }))

    expect(screen.queryByText('passport.jpg')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add front of licence' })).toBeInTheDocument()
  })

  const rejected = (identity: object) => ({ ...livingIn('NG'), steps: { ...livingIn('NG').steps, identity: { status: 'rejected', failureReason: 'IDENTITY_NOT_FOUND', ...identity } } })

  it('puts the failure in words and holds the button until the time the server gives', async () => {
    stubApi(rejected({ attemptsRemaining: 0, retryAvailableAt: new Date(Date.now() + 3_600_000).toISOString() }))
    renderWithProviders(<KycPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Your last check did not pass. We could not find a record')
    expect(screen.queryByText(/IDENTITY_NOT_FOUND/)).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/No attempts left todayYou can try again after .+ at \d/)
    expect(screen.getByRole('button', { name: /verify bvn/i })).toBeDisabled()
    expect(screen.getByRole('region', { name: 'Verification status' })).toHaveTextContent('Your attempts are used up for now')
  })

  it.each([
    ['gives no time', undefined, true],
    ['gives a time that has passed', '2020-01-01T00:00:00Z', false],
  ])('lets you try when the server %s', async (_, retryAvailableAt, noted) => {
    stubApi(rejected({ attemptsRemaining: 0, retryAvailableAt }))
    renderWithProviders(<KycPage />)

    expect(await screen.findByRole('button', { name: /verify bvn/i })).toBeEnabled()
    expect(screen.queryByText(/no attempts left today/i) !== null).toBe(noted)
  })

  it('says the limit is daily when a try is refused, and reads the status again', async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith('/kyc/status') ? Response.json(rejected({ attemptsRemaining: 1 })) : Response.json({ message: 'Too many requests' }, { status: 429 }),
    )
    vi.stubGlobal('fetch', fetch)
    renderWithProviders(<KycPage />)

    await userEvent.type(await screen.findByRole('textbox', { name: /bank verification number/i }), '12345678901')
    await userEvent.click(screen.getByRole('button', { name: /verify bvn/i }))

    expect(await screen.findByText(/The limit is daily/)).toBeInTheDocument()
    expect(screen.queryByText(/Too many requests/)).not.toBeInTheDocument()
    await waitFor(() => expect(fetch.mock.calls.filter(([url]) => url.endsWith('/kyc/status')).length).toBeGreaterThan(1))
  })

  it('points back to the profile when the region does not fit the country', async () => {
    stubApi(livingIn('NG'))
    renderWithProviders(<KycPage />)

    await userEvent.click(await screen.findByRole('radio', { name: /international id/i }))
    expect(screen.queryByRole('button', { name: /submit document/i })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Change country' }))
    expect(screen.getByRole('heading', { name: 'Profile basics' })).toBeInTheDocument()
  })
})
