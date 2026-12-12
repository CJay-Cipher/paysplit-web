import type { Income, SalaryAccount } from '@/features/dashboard/types'

export const CHANNELS = ['email', 'push', 'sms'] as const
export type Channel = (typeof CHANNELS)[number]
export const TOPICS = ['salaryReceived', 'splitCompleted', 'transferUpdates', 'accountUpdates'] as const
export type Topic = (typeof TOPICS)[number]

export type Preferences = Record<Channel, Record<Topic, boolean>>

export interface NotificationSettings {
  preferences: Preferences
  /** Human descriptions, keyed by topic, as the API words them */
  topics: Partial<Record<Topic, string>>
  /** Channels that really deliver today (the API says only email) */
  deliveredChannels: Channel[]
}

export interface Profile {
  id: string | null
  firstName: string
  lastName: string
  email: string
  phoneNumber: string | null
  profileImageUrl: string | null
  kycStatus: string
  tier: number | null
  memberSince: string | null
  /** True once identity is verified: the API refuses name changes after that */
  namesLocked: boolean
  passwordLastUpdated: string | null
  accountId: string | null
  salaryAccount: SalaryAccount
  income: Income | null
}
