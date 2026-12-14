import { useState } from 'react'
import { ArrowLeftRight, Bell, CheckCheck, Landmark, Scissors, ShieldCheck, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, Refreshing, Skeleton } from '@/components/ui/Feedback'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { Pagination } from '@/components/ui/Pagination'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { LedgerSurface } from '@/features/transactions/LedgerSurface'
import { cn } from '@/lib/cn'
import { errorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { useMarkAllRead, useMarkRead, useNotifications } from './api'
import type { AppNotification, NotificationKind } from './normalize'

const ICONS: Record<NotificationKind, LucideIcon> = { salary: Landmark, split: Scissors, transfer: ArrowLeftRight, account: ShieldCheck, other: Bell }

function Rows() {
  return (
    <LedgerSurface>
      <div role="status" aria-label="Loading notifications" className="divide-y divide-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-start gap-3 px-3 py-3.5 sm:px-4">
            <Skeleton className="size-8 shrink-0 rounded-full sm:size-9" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-40 max-w-full" />
              <Skeleton className="h-3 w-72 max-w-full" />
            </div>
            <Skeleton className="hidden h-3 w-32 md:block" />
          </div>
        ))}
      </div>
    </LedgerSurface>
  )
}

export default function NotificationsPage() {
  const toast = useToast()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [page, setPage] = useState(1)
  const query = useNotifications({ page, unreadOnly: filter === 'unread' })
  const markRead = useMarkRead()
  const markAll = useMarkAllRead()

  const open = (n: AppNotification) => {
    if (n.read || markRead.isPending) return
    markRead.mutate(n.id, { onError: (e) => toast.error(errorMessage(e, "We couldn't mark that as read.")) })
  }
  const readAll = () =>
    markAll.mutate(undefined, {
      onSuccess: () => toast.success('All notifications marked as read.'),
      onError: (e) => toast.error(errorMessage(e, "We couldn't mark them as read.")),
    })

  const unread = query.data?.unreadCount ?? 0

  return (
    <>
      <PageHeader title="Notifications" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]} />
      <PagePanel>
        <LedgerTray
          title={filter === 'unread' ? 'Unread Notifications' : 'All Notifications'}
          tools={
            <div className="flex items-center justify-between gap-2">
              <Segmented
                label="Filter notifications"
                className="border border-line max-[359px]:[&>button]:px-2.5"
                value={filter}
                onValueChange={(v) => {
                  setFilter(v)
                  setPage(1)
                }}
                items={[
                  { value: 'all', label: 'All' },
                  { value: 'unread', label: unread > 0 ? `Unread (${unread})` : 'Unread' },
                ]}
              />
              <Button variant="outline" onClick={readAll} loading={markAll.isPending} disabled={unread === 0} className="max-[359px]:px-3">
                <CheckCheck className="size-4" aria-hidden />
                <span>
                  Mark all<span className="max-sm:sr-only"> as read</span>
                </span>
              </Button>
            </div>
          }
        >
          {query.isPending ? (
            <Rows />
          ) : query.isError ? (
            <LedgerSurface>
              <ErrorState error={query.error} onRetry={() => void query.refetch()} />
            </LedgerSurface>
          ) : query.data.items.length === 0 ? (
            <LedgerSurface>
              <EmptyState
                icon={Bell}
                title={filter === 'unread' ? "You're all caught up" : 'No notifications yet'}
                description={filter === 'unread' ? 'There is nothing new to read.' : 'Salary credits, completed splits and account updates will show up here.'}
              />
            </LedgerSurface>
          ) : (
            <Refreshing busy={query.isPlaceholderData}>
              <LedgerSurface>
                <ul className="divide-y divide-line">
                  {query.data.items.map((n) => {
                    const Icon = ICONS[n.kind]
                    return (
                      <li key={n.id}>
                        {/* Stays a button once read, so keyboard focus is not lost as the row changes. */}
                        <button
                          type="button"
                          onClick={() => open(n)}
                          className={cn(
                            'flex w-full items-start gap-3 px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid sm:px-4',
                            n.read ? 'cursor-default' : 'bg-primary-50/50 hover:bg-primary-50',
                          )}
                        >
                          <span className={cn('grid size-8 shrink-0 place-items-center rounded-full sm:size-9', n.read ? 'bg-gray-50 text-muted' : 'bg-primary-100 text-action-ink')}>
                            <Icon className="size-4" aria-hidden />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-start md:justify-between md:gap-4">
                            <span className="min-w-0">
                              <span className={cn('block text-sm text-ink', n.read ? 'font-medium' : 'font-semibold')}>
                                {!n.read && <span className="sr-only">Unread: </span>}
                                {n.title}
                              </span>
                              {n.message && <span className="block text-[13px] leading-5 text-ink-soft">{n.message}</span>}
                            </span>
                            <span className="shrink-0 text-xs text-muted md:pt-0.5">{formatDateTime(n.createdAt)}</span>
                          </span>
                          {/* The space is kept on read rows too, so the times line up. */}
                          <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-action')} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </LedgerSurface>
              <div className="px-2 pb-1">
                <Pagination info={query.data.pagination} onPageChange={setPage} noun="notifications" />
              </div>
            </Refreshing>
          )}
        </LedgerTray>
      </PagePanel>
    </>
  )
}
