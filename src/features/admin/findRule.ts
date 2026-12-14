import type { SplitRule } from '@/features/rules/types'

/** The rule pointing at a destination: by its id, or by name when the API leaves the id out. */
export function findRule(rules: SplitRule[] | undefined, kind: SplitRule['destinationType'], destination: { id: string; name: string }): SplitRule | undefined {
  const idOf = (rule: SplitRule) => (kind === 'wallet' ? rule.walletId : rule.beneficiaryId)
  return rules?.find((rule) => rule.destinationType === kind && (idOf(rule) ? idOf(rule) === destination.id : rule.destinationName === destination.name))
}
