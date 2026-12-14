import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import type { CashFlow, CashFlowBucket, DashboardSummary, FundStatus, Income, SalaryAccount } from './types'

const STATUSES = ['not_issued', 'pending', 'active', 'failed', 'closed'] as const

export function toSalaryAccount(raw: unknown): SalaryAccount {
  const r: Raw = isRaw(raw) ? raw : {}
  const status = (str(r, 'status') ?? '').toLowerCase()
  return {
    status: (STATUSES as readonly string[]).includes(status) ? (status as SalaryAccount['status']) : 'unknown',
    accountNumber: str(r, 'accountNumber'),
    maskedAccountNumber: str(r, 'maskedAccountNumber'),
    bankName: str(r, 'bankName'),
    accountName: str(r, 'accountName'),
    balance: num(r, 'balance', 'availableBalance') ?? 0,
    actionRequired: str(r, 'actionRequired'),
  }
}

/** `{ income: null }` when nothing is saved yet; also accepts the bare income object. */
export function toIncome(raw: unknown): Income | null {
  const r = isRaw(raw) ? (raw.income === undefined ? raw : raw.income) : null
  if (!isRaw(r)) return null
  const monthlyAmount = num(r, 'monthlyAmount')
  const paydayDay = num(r, 'paydayDay')
  if (monthlyAmount === null || paydayDay === null) return null
  return { employerName: str(r, 'employerName') ?? '', monthlyAmount, paydayDay }
}

function fundStatus(value: string | null): FundStatus {
  const v = (value ?? '').toLowerCase()
  if (v === 'funded' || v === 'available' || v === 'sufficient' || v === 'ready') return 'funded'
  if (v === 'insufficient' || v === 'low' || v === 'underfunded') return 'insufficient'
  return 'unavailable'
}

/** The server splits a salary as it lands, so the message can say what happened. Null when it did not run. */
export function toCreditSplit(raw: unknown): 'split' | 'skipped' | null {
  const run = isRaw(raw) && raw.autoSplit === true ? obj(raw, 'splitRun') : null
  if (!run || str(run, 'status') === 'failed') return null
  return Array.isArray(run.skipped) && run.skipped.length > 0 ? 'skipped' : 'split'
}

export function toSummary(raw: unknown): DashboardSummary {
  const r: Raw = isRaw(raw) ? raw : {}
  const allocation = obj(r, 'splitAllocation') ?? {}
  const wallets = obj(r, 'wallets') ?? {}
  const next = obj(r, 'nextSplitRun') ?? {}
  const p = obj(r, 'partition') ?? {}
  return {
    firstName: str(r, 'firstName'),
    walletsTotal: num(wallets, 'total', 'totalBalance') ?? 0,
    walletsCount: num(wallets, 'activeCount', 'count') ?? 0,
    allocation: num(allocation, 'amount') ?? 0,
    allocationPercent: num(allocation, 'percentOfSalary') ?? 0,
    activeRules: num(allocation, 'activeRules') ?? 0,
    nextSplitDate: str(next, 'date'),
    fundStatus: fundStatus(str(next, 'fundStatus')),
    partition: {
      baselineSalary: num(p, 'baselineSalary') ?? 0,
      toWallets: num(p, 'toWallets') ?? 0,
      toBeneficiaries: num(p, 'toBeneficiaries') ?? 0,
      remaining: num(p, 'remaining') ?? 0,
      remainingPercent: num(p, 'remainingPercent') ?? 0,
    },
    unreadNotifications: num(r, 'unreadNotifications') ?? 0,
  }
}

export function toCashFlow(raw: unknown): CashFlow {
  const r: Raw = isRaw(raw) ? raw : {}
  const list = Array.isArray(r.buckets) ? r.buckets.filter(isRaw) : []
  const buckets: CashFlowBucket[] = list.map((b) => ({
    period: str(b, 'period') ?? '',
    inflow: num(b, 'inflow') ?? 0,
    toWallets: num(b, 'toWallets') ?? 0,
    toBeneficiaries: num(b, 'toBeneficiaries') ?? 0,
    movedBack: num(b, 'movedBack') ?? 0,
  }))
  const mom = obj(r, 'monthOverMonth')
  return {
    granularity: str(r, 'granularity') === 'day' ? 'day' : 'month',
    buckets,
    totalToWallets: buckets.reduce((sum, b) => sum + b.toWallets, 0),
    totalToBeneficiaries: buckets.reduce((sum, b) => sum + b.toBeneficiaries, 0),
    changePercent: mom ? num(mom, 'changePercent') : null,
  }
}
