import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import { listOf } from '@/features/destinations/normalize'
import type { Paged } from '@/features/destinations/api'
import { COUNTRIES } from '@/features/kyc/countries'
import { toSplitRunDetail } from '@/features/splits/normalize'
import { toTransactionDetail } from '@/features/transactions/normalize'
import type { AdminProfile, AdminTransactionDetail, AdminUser, KycCheck, Overview, PayIn, SalaryAccountSummary, SalaryPayment, SalaryPaymentDetail, SplitLine, Verification } from './types'

/**
 * The only place that knows what the admin API's objects look like. The OpenAPI file does not document
 * them, so every field is read tolerantly. If something shows up empty, adjust the key list here.
 */

export function toAdminProfile(payload: unknown): AdminProfile {
  const raw: Raw = isRaw(payload) ? (obj(payload, 'data') ?? payload) : {}
  const user = obj(raw, 'user', 'admin', 'profile') ?? raw
  const security = obj(raw, 'security') ?? {}
  return {
    firstName: str(user, 'firstName') ?? '',
    lastName: str(user, 'lastName') ?? '',
    email: str(user, 'email') ?? '',
    phoneNumber: str(user, 'phoneNumber', 'phone'),
    profileImageUrl: str(user, 'profileImageUrl', 'avatarUrl'),
    role: str(raw, 'roleLabel', 'role') ?? str(user, 'roleLabel', 'role'),
    accountId: str(raw, 'accountId') ?? str(user, 'accountId'),
    createdAt: str(raw, 'createdAt', 'memberSince') ?? str(user, 'createdAt'),
    passwordLastUpdated: str(security, 'passwordLastUpdated') ?? str(raw, 'passwordLastUpdated'),
  }
}

/** "super_admin" -> "Super Admin" */
export function roleLabel(role: string | null): string {
  if (!role) return 'Admin'
  return role
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
}

/** The object itself, whether it arrives bare or inside `{ data: {...} }` (or under one of the given keys). */
function unwrap(payload: unknown, ...keys: string[]): Raw {
  if (!isRaw(payload)) return {}
  return obj(payload, ...keys, 'data') ?? payload
}

/** A list with its page numbers, filling in what the API leaves out. */
export function toPaged<T>(payload: unknown, map: (raw: Raw) => T, asked: { page: number; limit: number }): Paged<T> {
  const raw: Raw = isRaw(payload) ? payload : {}
  const list = Array.isArray(payload) ? payload : (raw.data ?? raw.items ?? raw.results)
  const items = listOf(list).map(map)
  const meta = obj(raw, 'pagination', 'meta') ?? raw
  const total = num(meta, 'total', 'totalItems', 'count') ?? items.length
  const limit = num(meta, 'limit', 'pageSize') || asked.limit
  return { items, pagination: { total, limit, page: num(meta, 'page', 'currentPage') ?? asked.page, pages: num(meta, 'pages', 'totalPages') ?? Math.max(1, Math.ceil(total / limit)) } }
}

export function toOverview(payload: unknown): Overview {
  const raw = unwrap(payload, 'overview', 'stats')
  const users = obj(raw, 'users') ?? {}
  const salary = obj(raw, 'salary', 'salaryPaid', 'totalSalaryPaid') ?? {}
  const total = num(raw, 'totalUsers', 'users') ?? num(users, 'total')
  const verified = num(raw, 'verifiedUsers', 'verified') ?? num(users, 'verified')
  const unverified = num(raw, 'unverifiedUsers', 'unverified') ?? num(users, 'unverified') ?? (total !== null && verified !== null ? total - verified : null)
  const rate = num(raw, 'verificationRate', 'verificationRatePercent') ?? num(users, 'verificationRate')
  return {
    totalUsers: total,
    verifiedUsers: verified,
    unverifiedUsers: unverified,
    // Worked out here when we can: the API may send a share (0.62) or a percentage (62).
    verificationRate: total && verified !== null ? Math.round((verified / total) * 100) : rate === null ? null : Math.round(rate <= 1 ? rate * 100 : rate),
    salaryPaid: num(raw, 'totalSalaryPaid', 'salaryPaid', 'totalSalaryPaidKobo') ?? num(salary, 'total', 'amount', 'totalPaid'),
    recipients: num(raw, 'salaryRecipients', 'paidUsers', 'recipients', 'employeesPaid') ?? num(salary, 'recipients', 'users'),
  }
}

/** "******4321": only the last four digits of an account number are ever listed. */
export const maskAccount = (value: string | null): string | null => (value && /^\d{6,}$/.test(value) ? `******${value.slice(-4)}` : value)

const words = (value: string) => value.replace(/_/g, ' ').toLowerCase()
/** "KYC_NOT_APPROVED" -> "KYC not approved"; text that already reads as words is left alone. */
const sentence = (value: string | null) =>
  value && /^[A-Z0-9_]+$/.test(value)
    ? words(value)
        .replace(/\b(kyc|bvn|nin|id)\b/g, (w) => w.toUpperCase())
        .replace(/^\w/, (c) => c.toUpperCase())
    : value

function toSalaryAccountSummary(raw: Raw | null): SalaryAccountSummary | null {
  if (!raw) return null
  const bank = obj(raw, 'bank')
  const number = maskAccount(str(raw, 'maskedAccountNumber', 'accountNumberMasked', 'accountNumber'))
  const status = str(raw, 'status')?.toLowerCase() ?? null
  if (!number && !status) return null
  return { bankName: str(raw, 'bankName') ?? (bank ? str(bank, 'name') : null), number, currency: str(raw, 'currency') ?? 'NGN', status }
}

function toPayIn(raw: Raw | null, verified: boolean, account: SalaryAccountSummary | null): PayIn {
  const provisioned = Boolean(account?.number) && (account?.status === null || account?.status === 'active')
  const allowed = raw && typeof raw.eligible === 'boolean' ? raw.eligible : verified && provisioned
  const paidThisMonth = Boolean(raw && (raw.paidThisMonth === true || raw.alreadyPaid === true || str(raw, 'status')?.toLowerCase() === 'paid'))
  const reason = allowed ? null : (sentence(raw ? str(raw, 'reason', 'message', 'code') : null) ?? (!verified ? 'Identity not verified yet' : 'No active salary account yet'))
  return { eligible: allowed, reason, paidThisMonth }
}

/** "BVN + Biometrics": what proved who they are */
function kycMethodOf(kyc: Raw): string | null {
  const given = str(kyc, 'method', 'summary', 'label', 'idType')
  if (!given) return null
  return given
    .split(/\s*(?:\+|,|_AND_)\s*/i)
    .map((part) => (/^(bvn|nin)$/i.test(part) ? part.toUpperCase() : (sentence(part) ?? part).replace(/^[a-z]/, (c) => c.toUpperCase())))
    .join(' + ')
}

export function toAdminUser(raw: Raw): AdminUser {
  const user = obj(raw, 'user') ?? raw
  const kyc = obj(raw, 'kyc', 'verification') ?? {}
  const salary = obj(raw, 'salary', 'income') ?? {}
  const kycStatus = (str(kyc, 'status', 'kycStatus') ?? str(user, 'kycStatus') ?? str(raw, 'verificationStatus') ?? '').toLowerCase()
  const flag = raw.verified ?? raw.isVerified ?? kyc.verified ?? user.verified
  const verified = typeof flag === 'boolean' ? flag : ['approved', 'verified'].includes(kycStatus)
  const firstName = str(user, 'firstName') ?? ''
  const lastName = str(user, 'lastName') ?? ''
  const account = toSalaryAccountSummary(obj(raw, 'salaryAccount', 'account'))
  const country = str(user, 'countryName', 'country', 'countryCode') ?? str(raw, 'country', 'countryCode')
  return {
    id: str(user, 'id') ?? str(raw, 'userId') ?? '',
    firstName,
    lastName,
    name: [firstName, lastName].filter(Boolean).join(' ') || str(user, 'name', 'fullName') || str(user, 'email') || 'Unnamed user',
    email: str(user, 'email') ?? '',
    profileImageUrl: str(user, 'profileImageUrl', 'avatarUrl'),
    country: COUNTRIES.find((c) => c.code === country?.toUpperCase())?.name ?? country,
    joinedAt: str(user, 'joinedAt', 'createdAt') ?? str(raw, 'joinedAt', 'createdAt'),
    verified,
    kycMethod: kycMethodOf(kyc),
    status: str(user, 'status', 'accountStatus')?.toLowerCase() ?? null,
    salaryAccount: account,
    salaryPaid: num(raw, 'salaryPaid', 'totalSalaryPaid', 'totalAmountPaid', 'totalPaid'),
    payDay: num(raw, 'payDay', 'payday', 'salaryDay', 'payDate') ?? num(salary, 'payDay', 'salaryDay'),
    salaryAmount: num(raw, 'salaryAmount', 'expectedSalary') ?? num(salary, 'amount'),
    payIn: toPayIn(obj(raw, 'payIn'), verified, account),
  }
}

export function toSalaryPayment(raw: Raw): SalaryPayment {
  const user = obj(raw, 'user', 'employee', 'recipient') ?? {}
  const name = [str(user, 'firstName'), str(user, 'lastName')].filter(Boolean).join(' ')
  return {
    reference: str(raw, 'reference', 'payId', 'paymentReference', 'id') ?? '',
    userId: str(user, 'id') ?? str(raw, 'userId'),
    name: name || str(user, 'name', 'fullName') || str(raw, 'userName', 'employeeName', 'recipientName') || str(user, 'email') || 'Unknown user',
    email: str(user, 'email') ?? str(raw, 'userEmail', 'email'),
    amount: Math.abs(num(raw, 'amount', 'amountKobo', 'signedAmount') ?? 0),
    status: (str(raw, 'status') ?? 'unknown').toLowerCase(),
    createdAt: str(raw, 'createdAt', 'paidAt', 'receivedAt', 'date'),
  }
}

function toSplits(raw: Raw): SplitLine[] {
  // A split run, as the customer app reads it: what moved, then what was skipped.
  const run = obj(raw, 'splitRun', 'run', 'split')
  if (run) {
    const detail = toSplitRunDetail(run)
    const moved = detail.transactions.map((t): SplitLine => ({ name: t.title, destination: t.subtitle, requested: null, allocated: t.amount, status: t.status, reason: null }))
    const skipped = detail.skippedRules.map((r): SplitLine => ({ name: r.name, destination: null, requested: r.requested, allocated: 0, status: 'skipped', reason: sentence(r.reason) }))
    if (moved.length || skipped.length) return [...moved, ...skipped]
  }
  return listOf(raw.splits ?? raw.allocations ?? run?.items).map((line): SplitLine => {
    const rule = obj(line, 'rule', 'splitRule') ?? {}
    return {
      name: str(line, 'ruleName', 'name') ?? str(rule, 'name') ?? 'Split rule',
      destination: str(line, 'destinationName', 'destination', 'walletName', 'beneficiaryName'),
      requested: num(line, 'requestedAmount', 'requested'),
      allocated: num(line, 'allocatedAmount', 'allocated', 'amount'),
      status: (str(line, 'status') ?? 'success').toLowerCase(),
      reason: sentence(str(line, 'reason', 'skipReason', 'failureReason')),
    }
  })
}

export function toSalaryPaymentDetail(payload: unknown): SalaryPaymentDetail {
  const raw = unwrap(payload, 'payment', 'salaryPayment', 'transaction')
  const receipt = obj(raw, 'receipt') ?? {}
  const both: Raw = { ...receipt, ...raw }
  const account = obj(both, 'salaryAccount', 'account') ?? {}
  const run = obj(both, 'splitRun', 'run', 'split')
  return {
    ...toSalaryPayment(both),
    providerReference: str(both, 'providerReference', 'providerRef', 'externalReference', 'settlementReference'),
    sender: str(both, 'senderName', 'sender', 'from'),
    narration: str(both, 'narration', 'description'),
    bankName: str(both, 'bankName') ?? str(account, 'bankName'),
    accountNumber: maskAccount(str(both, 'maskedAccountNumber', 'accountNumber') ?? str(account, 'maskedAccountNumber', 'accountNumber')),
    fee: num(both, 'fee', 'feeAmount'),
    completedAt: str(both, 'completedAt', 'confirmedAt', 'settledAt'),
    failureReason: sentence(str(both, 'failureReason', 'failureMessage')),
    splits: toSplits(both),
    remaining: num(both, 'remainingSalary', 'remaining') ?? (run ? num(run, 'remainingSalary', 'remaining', 'remainder') : null),
  }
}

/** "+234 803 ••• 1928": enough to recognise a number, not enough to use it. Already masked text is left alone. */
export function maskPhone(value: string | null): string | null {
  if (!value || /[*•x]{2}/i.test(value)) return value
  const compact = value.replace(/[\s-]/g, '')
  if (compact.length < 9) return value
  const head = compact.startsWith('+') ? `${compact.slice(0, 4)} ${compact.slice(4, 7)}` : compact.slice(0, 4)
  return `${head} ••• ${compact.slice(-4)}`
}

/** A BVN, NIN, passport or licence number is never shown whole, whatever the API sends. */
export function maskId(value: string | null): string | null {
  if (!value || /[*•]{2}/.test(value)) return value
  return value.length > 4 ? `******${value.slice(-4)}` : '****'
}

function toKycCheck(raw: Raw): KycCheck {
  const done = raw.passed ?? raw.completed ?? raw.verified
  return {
    label: str(raw, 'label', 'name', 'title') ?? sentence(str(raw, 'type', 'key', 'step')) ?? 'Check',
    status: (str(raw, 'status') ?? (typeof done === 'boolean' ? (done ? 'approved' : 'pending') : 'pending')).toLowerCase(),
    submittedAt: str(raw, 'submittedAt', 'createdAt', 'date'),
    reviewedBy: str(raw, 'reviewedBy', 'verifiedBy', 'approvedBy', 'by', 'source'),
  }
}

export function toVerification(payload: unknown): Verification {
  const raw = unwrap(payload, 'verification', 'profile')
  const account = obj(raw, 'accountDetails', 'salaryAccount', 'account') ?? {}
  const other = obj(raw, 'otherDetails', 'other', 'details') ?? {}
  const kyc = obj(raw, 'kyc') ?? {}
  const user = obj(raw, 'user') ?? {}
  const both: Raw = { ...user, ...raw, ...other }
  const bank = obj(account, 'bank')
  return {
    accountNumber: str(account, 'accountNumber', 'maskedAccountNumber') ?? str(raw, 'accountNumber'),
    accountName: str(account, 'accountName', 'name') ?? str(raw, 'accountName'),
    bankName: str(account, 'bankName') ?? (bank ? str(bank, 'name') : null) ?? str(raw, 'bankName'),
    salaryAmount: num(both, 'salaryAmount', 'expectedSalary'),
    phone: maskPhone(str(both, 'maskedPhoneNumber', 'phoneNumber', 'phone')),
    idNumber: maskId(str(both, 'maskedId', 'maskedIdNumber', 'governmentId', 'idNumber', 'bvn', 'nin') ?? str(kyc, 'maskedId', 'idNumber')),
    checks: listOf(raw.checklist ?? raw.kycChecklist ?? raw.checks ?? kyc.checklist ?? kyc.checks).map(toKycCheck),
  }
}

export function toAdminTransaction(payload: unknown): AdminTransactionDetail {
  const raw = unwrap(payload, 'transaction')
  const outer: Raw = isRaw(payload) ? payload : {}
  const receipt = obj(raw, 'receipt') ?? obj(outer, 'receipt') ?? {}
  const both: Raw = { ...receipt, ...raw }
  return { ...toTransactionDetail(both), providerReference: str(both, 'providerReference', 'providerRef', 'externalReference') ?? str(outer, 'providerReference') }
}
