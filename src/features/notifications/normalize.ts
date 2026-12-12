import { isRaw, str, type Raw } from '@/lib/loose'
import { listOf } from '@/features/destinations/normalize'

/** Notification objects are not in the OpenAPI file, so every field is read tolerantly. */
export type NotificationKind = 'salary' | 'split' | 'transfer' | 'account' | 'other'

export interface AppNotification {
  id: string
  title: string
  message: string | null
  kind: NotificationKind
  read: boolean
  createdAt: string | null
}

function kindOf(raw: Raw): NotificationKind {
  const text = (str(raw, 'topic', 'type', 'category', 'event') ?? '').toLowerCase()
  if (text.includes('salary')) return 'salary'
  if (text.includes('split')) return 'split'
  if (text.includes('transfer') || text.includes('beneficiary')) return 'transfer'
  if (text.includes('account') || text.includes('kyc') || text.includes('password') || text.includes('security')) return 'account'
  return 'other'
}

export function toNotification(raw: Raw): AppNotification {
  const status = (str(raw, 'status') ?? '').toLowerCase()
  const read = typeof raw.isRead === 'boolean' ? raw.isRead : typeof raw.read === 'boolean' ? raw.read : Boolean(raw.readAt) || status === 'read'
  return {
    id: str(raw, 'id') ?? crypto.randomUUID(),
    title: str(raw, 'title', 'subject', 'heading') ?? 'Notification',
    message: str(raw, 'message', 'body', 'description', 'content'),
    kind: kindOf(raw),
    read,
    createdAt: str(raw, 'createdAt', 'timestamp', 'sentAt'),
  }
}

export const toNotifications = (payload: unknown): AppNotification[] => listOf(isRaw(payload) ? payload : {}).map(toNotification)
