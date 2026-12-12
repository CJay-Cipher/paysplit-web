import { Badge } from '@/components/ui/Badge'
import { runOutcome, type SplitRun } from './normalize'

/** Whole-split status in the product's words (Successful, Partially completed, Failed, Pending). */
export function OutcomeBadge({ run }: { run: Pick<SplitRun, 'status' | 'applied' | 'skipped'> }) {
  const o = runOutcome(run)
  return <Badge tone={o.tone}>{o.label}</Badge>
}
