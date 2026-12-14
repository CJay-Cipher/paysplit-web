import { isRaw, num, obj, str, type Raw } from '@/lib/loose'
import { FALLBACK_ACCENTS, type ActivityItem, type Beneficiary, type LinkedRule, type Wallet } from './types'

/**
 * The only place that knows what the wallet / beneficiary / activity objects look like.
 * Response shapes are not in the OpenAPI document, so every field is read tolerantly and
 * falls back to a safe value. If a field shows up empty in the UI, adjust the key list here.
 */

const accentHex = (key: string) => FALLBACK_ACCENTS.find((a) => a.key === key)?.hex ?? null

export function toLinkedRule(value: unknown): LinkedRule | null {
  if (!isRaw(value)) return null
  const id = str(value, 'id')
  if (!id) return null
  const type = (str(value, 'method', 'type', 'ruleType', 'valueType') ?? '').toLowerCase()
  const status = (str(value, 'status') ?? '').toLowerCase()
  return {
    id,
    name: str(value, 'name', 'ruleName') ?? 'Split rule',
    method: type.includes('percent') ? 'percentage' : type.includes('fix') ? 'fixed' : 'unknown',
    value: num(value, 'value', 'amount', 'percentage', 'percent'),
    status: status === 'active' || status === 'paused' ? status : 'unknown',
    updatedAt: str(value, 'updatedAt'),
  }
}

export function toWallet(raw: Raw): Wallet {
  const category = obj(raw, 'category')
  const accent = str(raw, 'accentColor', 'accentColour', 'color', 'colour') ?? 'blue'
  const balance = num(raw, 'balance', 'availableBalance', 'currentBalance') ?? 0
  const target = num(raw, 'targetAmount', 'target', 'goalAmount')
  const apiProgress = num(raw, 'progressPercent', 'goalProgress', 'progress')
  const progress = target && target > 0 ? Math.min(100, Math.round(apiProgress ?? (balance / target) * 100)) : null
  return {
    id: str(raw, 'id') ?? '',
    name: str(raw, 'name') ?? 'Untitled wallet',
    categoryId: str(raw, 'categoryId') ?? (category ? str(category, 'id') : null),
    categoryName: (category ? str(category, 'name') : null) ?? str(raw, 'categoryName'),
    accent,
    accentHex: str(raw, 'accentHex', 'colorHex', 'hex') ?? accentHex(accent),
    balance,
    target: target && target > 0 ? target : null,
    progress,
    // The live API puts a wallet's totals under `stats`.
    totalAllocated: num(raw, 'totalAllocated', 'allocatedTotal', 'totalIn') ?? num(obj(raw, 'stats') ?? {}, 'totalAllocated'),
    totalMovedBack: num(raw, 'totalMovedBack', 'movedBackTotal', 'totalOut', 'totalMoved') ?? num(obj(raw, 'stats') ?? {}, 'totalMovedBack'),
    pending: num(raw, 'pendingAmount', 'pendingBalance', 'pending'),
    createdAt: str(raw, 'createdAt'),
    rule: toLinkedRule(raw.splitRule ?? raw.rule ?? raw.linkedRule),
  }
}

export function toBeneficiary(raw: Raw): Beneficiary {
  const category = obj(raw, 'category')
  const bank = obj(raw, 'bank')
  const status = (str(raw, 'status') ?? 'active').toLowerCase()
  return {
    id: str(raw, 'id') ?? '',
    name: str(raw, 'accountName', 'name', 'recipientName') ?? 'Unnamed recipient',
    bankName: str(raw, 'bankName') ?? (bank ? str(bank, 'name') : null),
    bankCode: str(raw, 'bankCode') ?? (bank ? str(bank, 'code') : null),
    accountNumber: str(raw, 'maskedAccountNumber', 'accountNumberMasked', 'accountNumber'),
    categoryId: str(raw, 'categoryId') ?? (category ? str(category, 'id') : null),
    categoryName: (category ? str(category, 'name') : null) ?? str(raw, 'categoryName'),
    narration: str(raw, 'narration'),
    status: status === 'paused' ? 'paused' : 'active',
    nextSplit: str(raw, 'nextSplitDate', 'nextSplit', 'nextSplitRun'),
    totalAllocated: num(raw, 'totalAllocated', 'allocatedTotal', 'totalSent'),
    createdAt: str(raw, 'createdAt'),
    rule: toLinkedRule(raw.splitRule ?? raw.rule ?? raw.linkedRule),
  }
}

export function categoryOf(...sources: (Raw | null)[]): string | null {
  for (const source of sources) {
    if (!source) continue
    const category = obj(source, 'category')
    const name = (category ? str(category, 'name') : null) ?? str(source, 'categoryName')
    if (name) return name
  }
  return null
}

/** Works for wallet activity, wallet history and beneficiary transfer history rows. */
export function toActivity(raw: Raw): ActivityItem {
  const typeText = `${str(raw, 'type', 'kind', 'category') ?? ''} ${str(raw, 'direction') ?? ''}`.toLowerCase()
  const signed = num(raw, 'signedAmount', 'amount', 'amountKobo') ?? 0
  const outgoing = /out|debit|move|withdraw|transfer/.test(typeText) && !/\bin\b|credit|allocat/.test(typeText)
  const wallet = obj(raw, 'wallet')
  const beneficiary = obj(raw, 'beneficiary')
  return {
    id: str(raw, 'id') ?? crypto.randomUUID(),
    reference: str(raw, 'reference', 'settlementReference', 'ref'),
    title:
      str(raw, 'description', 'title', 'narration') ??
      (wallet ? str(wallet, 'name') : null) ??
      (beneficiary ? str(beneficiary, 'accountName', 'name') : null) ??
      (outgoing ? 'Money out' : 'Money in'),
    subtitle: (wallet ? str(wallet, 'name') : null) ?? str(raw, 'walletName', 'destinationName', 'recipientName'),
    amount: Math.abs(signed),
    direction: signed < 0 ? 'out' : outgoing ? 'out' : 'in',
    status: (str(raw, 'status') ?? 'success').toLowerCase(),
    createdAt: str(raw, 'createdAt', 'timestamp', 'date'),
    category: categoryOf(raw, wallet, beneficiary),
  }
}

/** Reads a list from either a bare array or a `{ data: [] }` envelope. */
export function listOf(payload: unknown): Raw[] {
  const list = Array.isArray(payload) ? payload : isRaw(payload) && Array.isArray(payload.data) ? payload.data : []
  return list.filter(isRaw)
}
