import { ArrowRight, Info, Split } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { describeMethod } from '@/features/rules/describe'
import { ordinal } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { useActiveRules } from './api'
import type { AdminUser } from './types'

function ActiveRules({ userId }: { userId: string }) {
  const query = useActiveRules(userId)
  if (query.isPending) return <ListSkeleton rows={2} label="Loading split rules" />
  if (query.isError) return <ErrorState error={query.error} title="We couldn't load the split rules" onRetry={() => void query.refetch()} className="py-4" />
  if (query.data.length === 0) return <EmptyState icon={Split} title="No active split rules" description="A salary would stay in the salary account." className="py-4" />
  return (
    <ol className="divide-y divide-line">
      {query.data.map((rule) => (
        <li key={rule.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-50 text-xs font-semibold tabular-nums text-action-ink">
            <span className="sr-only">Priority </span>
            {rule.priority}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-ink">{rule.name}</span>
            <span className="block truncate text-xs text-muted">
              To {rule.destinationName ?? (rule.destinationType === 'wallet' ? 'a wallet' : 'a beneficiary')}
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-xs font-medium text-ink-soft sm:text-[13px]">{describeMethod(rule)}</span>
        </li>
      ))}
    </ol>
  )
}

function Review({ user }: { user: AdminUser }) {
  const account = user.salaryAccount
  const facts: [string, string | null][] = [
    ['Bank', account?.bankName ?? null],
    ['Account', account ? [account.number, account.currency].filter(Boolean).join(' ') || null : null],
    ['Expected salary', user.salaryAmount === null ? null : formatKobo(user.salaryAmount)],
    ['Pay day', user.payDay === null ? null : `${ordinal(user.payDay)} of the month`],
  ]
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-panel p-2">
      <div className="rounded-xl border border-line bg-surface">
        <div className="flex items-center gap-3 border-b border-line px-3 py-3">
          <Avatar src={user.profileImageUrl} firstName={user.firstName} lastName={user.lastName} className="size-10 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-ink">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          {user.payIn.paidThisMonth && <Badge tone="success">Paid this month</Badge>}
        </div>
        <dl className="px-3 py-1.5 text-sm">
          {facts.map(
            ([label, value]) =>
              value && (
                <div key={label} className="flex items-start justify-between gap-4 py-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="min-w-0 break-words text-right font-medium text-ink">{value}</dd>
                </div>
              ),
          )}
        </dl>
      </div>

      <section className="rounded-xl border border-line bg-surface">
        <h3 className="border-b border-line px-3 py-2.5 text-sm font-semibold text-ink">Active split rules</h3>
        <ActiveRules userId={user.id} />
      </section>

      {/* The API has no way for an admin to send a salary, so this says so rather than pretend. */}
      <div className="flex items-start gap-2.5 rounded-xl bg-warning-tint px-3.5 py-3 text-[13px] text-warning-ink">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          <span className="font-semibold">Salary can't be sent from here yet.</span> The service has no admin pay-in, so nothing is paid and no money moves.
        </p>
      </div>
    </div>
  )
}

/** What a salary to this person would reach, and what their rules would then do with it. */
export function PaySalaryModal({ user, onClose, onUserPage }: { user: AdminUser | null; onClose: () => void; onUserPage?: boolean }) {
  return (
    <Modal
      open={user !== null}
      onOpenChange={(open) => !open && onClose()}
      size="md"
      placement="top-right"
      align="left"
      title="Review salary"
      // With nothing to press inside, the keyboard still has to be able to scroll it.
      focusableBody
      footer={
        user &&
        !onUserPage && (
          <Link
            to={`/admin/users/${user.id}`}
            className="flex h-11 items-center justify-center gap-2 rounded-control text-sm font-medium text-action-ink hover:bg-primary-50 sm:ml-auto sm:w-fit sm:px-5"
          >
            View user <ArrowRight className="size-4" aria-hidden />
          </Link>
        )
      }
    >
      {user && <Review user={user} />}
    </Modal>
  )
}
