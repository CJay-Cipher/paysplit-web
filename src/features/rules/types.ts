export type RuleMethod = 'fixed' | 'percentage'
export type RuleStatus = 'active' | 'paused'
export type DestinationKind = 'wallet' | 'beneficiary'

export interface SplitRule {
  id: string
  name: string
  /** 1 to 100. Lower runs first. */
  priority: number
  destinationType: DestinationKind
  walletId: string | null
  beneficiaryId: string | null
  destinationName: string | null
  /** The recipient's bank, when the rule carries it */
  destinationBank: string | null
  method: RuleMethod
  /** Kobo for fixed rules, percent of salary for percentage rules */
  value: number
  status: RuleStatus
  createdAt: string | null
  /** Kobo moved by this rule this month, when the API provides it */
  allocatedThisMonth: number | null
}

export interface RuleSummary {
  /** Kobo */
  baselineSalary: number
  totalAllocated: number
  allocatedPercent: number
  remainder: number
  remainderPercent: number
  overAllocated: boolean
  activeRules: number
  toWallets: number
  toBeneficiaries: number
}
