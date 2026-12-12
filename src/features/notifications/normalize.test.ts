import { toNotification, toNotifications } from './normalize'

describe('notification normalizer', () => {
  it('reads read state from any of the usual fields', () => {
    expect(toNotification({ id: '1', isRead: true }).read).toBe(true)
    expect(toNotification({ id: '2', readAt: '2026-01-01T00:00:00Z' }).read).toBe(true)
    expect(toNotification({ id: '3', status: 'UNREAD' }).read).toBe(false)
    expect(toNotification({ id: '4' }).read).toBe(false)
  })

  it('maps a topic to a kind and picks title and message', () => {
    const n = toNotification({ id: '5', type: 'SPLIT_COMPLETED', title: 'Split done', body: 'Money moved' })
    expect(n).toMatchObject({ kind: 'split', title: 'Split done', message: 'Money moved' })
  })

  it('reads a list envelope', () => {
    expect(toNotifications({ data: [{ id: 'a' }, { id: 'b' }], unreadCount: 2 })).toHaveLength(2)
    expect(toNotifications(null)).toEqual([])
  })
})
