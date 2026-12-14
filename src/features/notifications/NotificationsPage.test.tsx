import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders, stubFetch } from '@/test/render'
import NotificationsPage from './NotificationsPage'

const data = [
  { id: 'n1', type: 'salary', title: 'Salary received', message: 'It landed.', isRead: false },
  { id: 'n2', type: 'account', title: 'Identity verified', isRead: true },
]

const posts = (fetch: ReturnType<typeof stubFetch>) =>
  fetch.mock.calls.map((c) => c as unknown as [string, RequestInit]).filter(([, init]) => init.method === 'POST').map(([url]) => url)

describe('NotificationsPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('marks an unread item read when it is opened, and leaves a read one alone', async () => {
    const fetch = stubFetch(200, { data, unreadCount: 1, pagination: { total: 2, page: 1, limit: 10, pages: 1 } })
    renderWithProviders(<NotificationsPage />)

    await userEvent.click(await screen.findByRole('button', { name: /Identity verified/ }))
    expect(posts(fetch)).toEqual([])

    await userEvent.click(screen.getByRole('button', { name: /Unread:\s*Salary received/ }))
    expect(posts(fetch)).toEqual([expect.stringContaining('/notifications/n1/read')])
    expect(screen.getByRole('tab', { name: 'Unread (1)' })).toBeInTheDocument()
  })

  it('has nothing to mark when all is read', async () => {
    stubFetch(200, { data: [data[1]], unreadCount: 0, pagination: { total: 1, page: 1, limit: 10, pages: 1 } })
    renderWithProviders(<NotificationsPage />)

    await screen.findByRole('button', { name: /Identity verified/ })
    expect(screen.getByRole('button', { name: /Mark all\s*as read/ })).toBeDisabled()
  })
})
