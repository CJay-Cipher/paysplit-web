export interface LinkedRule {
  id: string
  name: string
  method: 'fixed' | 'percentage' | 'unknown'
  /** Kobo for fixed rules, percent for percentage rules */
  value: number | null
  status: 'active' | 'paused' | 'unknown'
  updatedAt: string | null
}

export interface Wallet {
  id: string
  name: string
  categoryId: string | null
  categoryName: string | null
  accent: string
  accentHex: string | null
  /** Kobo */
  balance: number
  /** Kobo, null when "No targeted amount" */
  target: number | null
  /** 0 to 100, null when there is no target */
  progress: number | null
  totalAllocated: number | null
  totalMovedBack: number | null
  /** Kobo still waiting to settle in this wallet, when the API says */
  pending: number | null
  createdAt: string | null
  rule: LinkedRule | null
}

export interface Beneficiary {
  id: string
  name: string
  bankName: string | null
  bankCode: string | null
  accountNumber: string | null
  categoryId: string | null
  categoryName: string | null
  narration: string | null
  status: 'active' | 'paused'
  nextSplit: string | null
  totalAllocated: number | null
  createdAt: string | null
  rule: LinkedRule | null
}

export interface ActivityItem {
  id: string
  reference: string | null
  title: string
  subtitle: string | null
  /** Kobo, always positive; use `direction` for the sign */
  amount: number
  direction: 'in' | 'out'
  status: string
  createdAt: string | null
  /** The wallet's or beneficiary's category, when the API sends one */
  category: string | null
}

export interface Bank {
  code: string
  name: string
}

export interface Category {
  id: string
  name: string
  slug?: string
}

export interface AccentColor {
  key: string
  hex: string
}

export const FALLBACK_ACCENTS: AccentColor[] = [
  { key: 'green', hex: '#22A447' },
  { key: 'orange', hex: '#F5582A' },
  { key: 'purple', hex: '#8B3DF5' },
  { key: 'blue', hex: '#4BA3F2' },
  { key: 'red', hex: '#E5484D' },
  { key: 'yellow', hex: '#F5B82A' },
  { key: 'teal', hex: '#14B8A6' },
  { key: 'pink', hex: '#EC4899' },
]
