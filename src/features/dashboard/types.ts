export type FundStatus = 'funded' | 'insufficient' | 'unavailable'

export interface SalaryAccount {
  status: 'not_issued' | 'pending' | 'active' | 'failed' | 'closed' | 'unknown'
  accountNumber: string | null
  maskedAccountNumber: string | null
  bankName: string | null
  accountName: string | null
  /** Kobo */
  balance: number
  actionRequired: string | null
}

export interface Income {
  employerName: string
  /** Kobo */
  monthlyAmount: number
  /** 1 to 31 */
  paydayDay: number
}

export interface DashboardSummary {
  firstName: string | null
  /** Kobo, total in all wallets */
  walletsTotal: number
  walletsCount: number
  /** Kobo moved by active rules per salary */
  allocation: number
  allocationPercent: number
  activeRules: number
  nextSplitDate: string | null
  fundStatus: FundStatus
  partition: {
    baselineSalary: number
    toWallets: number
    toBeneficiaries: number
    remaining: number
    remainingPercent: number
  }
  unreadNotifications: number
}

export interface CashFlowBucket {
  /** "2026-04" for months, "2026-04-12" for days */
  period: string
  inflow: number
  toWallets: number
  toBeneficiaries: number
  movedBack: number
}

export interface CashFlow {
  granularity: 'month' | 'day'
  buckets: CashFlowBucket[]
  totalToWallets: number
  totalToBeneficiaries: number
  /** Percent change of this month against last month, null when there is nothing to compare */
  changePercent: number | null
}
