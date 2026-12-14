import type { TransactionDetail } from '@/features/transactions/normalize'

export interface AdminProfile {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string | null
  profileImageUrl: string | null
  /** As the API sends it, such as "super_admin" */
  role: string | null
  accountId: string | null
  createdAt: string | null
  passwordLastUpdated: string | null
}

export interface Overview {
  totalUsers: number | null
  verifiedUsers: number | null
  unverifiedUsers: number | null
  /** 0 to 100 */
  verificationRate: number | null
  /** Kobo, confirmed salary receipts only */
  salaryPaid: number | null
  /** How many people that money went to */
  recipients: number | null
}

export interface SalaryAccountSummary {
  bankName: string | null
  /** Masked */
  number: string | null
  currency: string
  status: string | null
}

/** Whether a test salary can be paid to this person, and why not */
export interface PayIn {
  eligible: boolean
  reason: string | null
  paidThisMonth: boolean
}

export interface AdminUser {
  id: string
  name: string
  firstName: string
  lastName: string
  email: string
  profileImageUrl: string | null
  country: string | null
  joinedAt: string | null
  verified: boolean
  /** What proved who they are, such as "BVN + Biometrics" */
  kycMethod: string | null
  /** The account's own state, when the API sends one */
  status: string | null
  salaryAccount: SalaryAccountSummary | null
  /** Kobo */
  salaryPaid: number | null
  /** Day of the month salary is expected */
  payDay: number | null
  /** Kobo */
  salaryAmount: number | null
  payIn: PayIn
}

export interface SalaryPayment {
  /** What opens the payment's details */
  reference: string
  userId: string | null
  name: string
  email: string | null
  /** Kobo */
  amount: number
  status: string
  createdAt: string | null
}

/** What one split rule did with a salary */
export interface SplitLine {
  name: string
  destination: string | null
  /** Kobo */
  requested: number | null
  /** Kobo */
  allocated: number | null
  status: string
  reason: string | null
}

export interface SalaryPaymentDetail extends SalaryPayment {
  providerReference: string | null
  sender: string | null
  narration: string | null
  bankName: string | null
  accountNumber: string | null
  /** Kobo */
  fee: number | null
  completedAt: string | null
  failureReason: string | null
  splits: SplitLine[]
  /** Kobo left in the salary account after the split */
  remaining: number | null
}

/** One line of the identity checklist */
export interface KycCheck {
  label: string
  status: string
  submittedAt: string | null
  reviewedBy: string | null
}

/** The Profile & Verification tab. Numbers that identify someone arrive here already masked. */
export interface Verification {
  accountNumber: string | null
  accountName: string | null
  bankName: string | null
  /** Kobo */
  salaryAmount: number | null
  phone: string | null
  idNumber: string | null
  checks: KycCheck[]
}

export type AdminTransactionDetail = TransactionDetail & { providerReference: string | null }
