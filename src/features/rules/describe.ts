import { formatKobo } from '@/lib/money'
import type { SplitRule } from './types'

/** "20% of salary" or "₦30,000 fixed" */
export const describeMethod = (rule: Pick<SplitRule, 'method' | 'value'>) =>
  rule.method === 'percentage' ? `${rule.value}% of salary` : `${formatKobo(rule.value)} fixed`
