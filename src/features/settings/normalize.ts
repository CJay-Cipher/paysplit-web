import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import { toIncome, toSalaryAccount } from '@/features/dashboard/normalize'
import { CHANNELS, TOPICS, type Channel, type NotificationSettings, type Preferences, type Profile, type Topic } from './types'

const flag = (raw: Raw | null, key: string, fallback: boolean) => (raw && typeof raw[key] === 'boolean' ? (raw[key] as boolean) : fallback)

export function toPreferences(raw: unknown): Preferences {
  const source = isRaw(raw) ? raw : {}
  const result = {} as Preferences
  for (const channel of CHANNELS) {
    const row = obj(source, channel)
    result[channel] = {} as Record<Topic, boolean>
    for (const topic of TOPICS) result[channel][topic] = flag(row, topic, true)
  }
  return result
}

/** Accepts `{ preferences, topics, deliveredChannels }` or the bare preferences object. */
export function toNotificationSettings(payload: unknown): NotificationSettings {
  const raw: Raw = isRaw(payload) ? payload : {}
  const prefs = obj(raw, 'preferences') ?? raw
  const topicsRaw = obj(raw, 'topics') ?? {}
  const topics: NotificationSettings['topics'] = {}
  for (const topic of TOPICS) {
    const text = str(topicsRaw, topic)
    if (text) topics[topic] = text
  }
  const delivered = Array.isArray(raw.deliveredChannels) ? raw.deliveredChannels.filter((c): c is Channel => (CHANNELS as readonly unknown[]).includes(c)) : ['email' as Channel]
  return { preferences: toPreferences(prefs), topics, deliveredChannels: delivered }
}

export function toProfile(payload: unknown): Profile {
  const raw: Raw = isRaw(payload) ? payload : {}
  const user = obj(raw, 'user') ?? {}
  const security = obj(raw, 'security') ?? {}
  return {
    id: str(user, 'id'),
    firstName: str(user, 'firstName') ?? '',
    lastName: str(user, 'lastName') ?? '',
    email: str(user, 'email') ?? '',
    phoneNumber: str(user, 'phoneNumber'),
    profileImageUrl: str(user, 'profileImageUrl'),
    kycStatus: (str(user, 'kycStatus') ?? 'not_started').toLowerCase(),
    tier: num(raw, 'tier'),
    memberSince: str(raw, 'memberSince') ?? str(user, 'createdAt'),
    namesLocked: raw.namesLocked === true,
    passwordLastUpdated: str(security, 'passwordLastUpdated'),
    accountId: str(raw, 'accountId'),
    salaryAccount: toSalaryAccount(raw.salaryAccount),
    income: toIncome(raw.income === undefined ? null : { income: raw.income }),
  }
}
