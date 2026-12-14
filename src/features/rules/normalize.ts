import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import type { RuleSummary, SplitRule } from './types'

/** Same idea as destinations/normalize.ts: the one place that knows what a rule looks like. */

/** The server's label is "Name (Access bank)" for a recipient; the bank is only given there. */
function bankInLabel(label: string | null, name: string | null): string | null {
  if (!label || !name || !label.startsWith(`${name} (`) || !label.endsWith(')')) return null
  return label.slice(name.length + 2, -1)
}

export function toRule(raw: Raw): SplitRule {
  // The live API nests { type, id, name, label } under `destination`; the other shapes are kept as fallbacks.
  const target = obj(raw, 'destination')
  const wallet = obj(raw, 'wallet')
  const beneficiary = obj(raw, 'beneficiary')
  const bank = beneficiary ? obj(beneficiary, 'bank') : null
  const typeText = (str(raw, 'destinationType', 'destination_type', 'type') ?? (target ? str(target, 'type') : null) ?? '').toLowerCase()
  const destinationType = typeText.includes('benef') || (!typeText && beneficiary) ? 'beneficiary' : 'wallet'
  const status = (str(raw, 'status') ?? 'active').toLowerCase()
  const method = (str(raw, 'method') ?? 'fixed').toLowerCase()
  const targetId = target ? str(target, 'id') : null
  const targetName = target ? str(target, 'name') : null
  const toBeneficiary = destinationType === 'beneficiary'
  return {
    id: str(raw, 'id') ?? '',
    name: str(raw, 'name') ?? 'Untitled rule',
    priority: num(raw, 'priority') ?? 100,
    destinationType,
    walletId: str(raw, 'walletId') ?? (wallet ? str(wallet, 'id') : null) ?? (toBeneficiary ? null : targetId),
    beneficiaryId: str(raw, 'beneficiaryId') ?? (beneficiary ? str(beneficiary, 'id') : null) ?? (toBeneficiary ? targetId : null),
    destinationName:
      str(raw, 'destinationName') ?? (wallet ? str(wallet, 'name') : null) ?? (beneficiary ? str(beneficiary, 'accountName', 'name') : null) ?? targetName,
    destinationBank: beneficiary
      ? (str(beneficiary, 'bankName') ?? (bank ? str(bank, 'name') : null))
      : toBeneficiary && target
        ? bankInLabel(str(target, 'label'), targetName)
        : null,
    method: method.startsWith('percent') ? 'percentage' : 'fixed',
    value: num(raw, 'value') ?? 0,
    status: status === 'paused' ? 'paused' : 'active',
    createdAt: str(raw, 'createdAt'),
    allocatedThisMonth: num(raw, 'allocatedThisMonth', 'allocatedAmount', 'thisMonth'),
  }
}

export function toRuleFromResponse(payload: unknown): SplitRule {
  if (!isRaw(payload)) return toRule({})
  return toRule(isRaw(payload.rule) ? payload.rule : payload)
}

export function toSummary(raw: unknown): RuleSummary {
  const r: Raw = isRaw(raw) ? raw : {}
  return {
    baselineSalary: num(r, 'baselineSalary') ?? 0,
    totalAllocated: num(r, 'totalAllocated') ?? 0,
    allocatedPercent: num(r, 'allocatedPercent') ?? 0,
    remainder: num(r, 'remainder') ?? 0,
    remainderPercent: num(r, 'remainderPercent') ?? 0,
    overAllocated: r.overAllocated === true,
    activeRules: num(r, 'activeRules') ?? 0,
    toWallets: num(r, 'toWallets') ?? 0,
    toBeneficiaries: num(r, 'toBeneficiaries') ?? 0,
  }
}
