import { useState } from 'react'
import { ArrowLeftRight, Bell, CheckCheck, Landmark, Scissors, ShieldCheck, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback'
import { Pagination } from '@/components/ui/Pagination'
import { Segmented } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'
import { errorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { useMarkAllRead, useMarkRead, useNotifications } from './api'
import type { AppNotification, NotificationKind } from './normalize'

const ICONS: Record<NotificationKind, LucideIcon> = { salary: Landmark, split: Scissors, transfer: ArrowLeftRight, account: ShieldCheck, other: Bell }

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
      <PageHeader
        title="Notifications"
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]}
        actions={
          <Button variant="outline" onClick={readAll} loading={markAll.isPending} disabled={unread === 0} className="w-full sm:w-auto">
            <CheckCheck className="size-4" aria-hidden /> Mark all as read
          </Button>
        }
      />
      <div className="mb-5">
        <Segmented
          label="Filter notifications"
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
      </div>
      <Card className="p-2 sm:p-4">
        {query.isPending ? (
          <ListSkeleton label="Loading notifications" />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? "You're all caught up" : 'No notifications yet'}
            description={filter === 'unread' ? 'There is nothing new to read.' : 'Salary credits, completed splits and account updates will show up here.'}
          />
        ) : (
          <div className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')} aria-busy={query.isPlaceholderData}>
            <ul className="divide-y divide-line">
              {query.data.items.map((n) => {
                const Icon = ICONS[n.kind]
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => open(n)}
                      className={cn('flex w-full items-start gap-3.5 rounded-control px-3 py-4 text-left transition-colors sm:px-4', n.read ? 'cursor-default' : 'hover:bg-primary-50/60')}
                    >
                      <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', n.read ? 'bg-gray-50 text-muted' : 'bg-primary-50 text-action-ink')}>
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm text-ink', n.read ? 'font-medium' : 'font-semibold')}>
                          {!n.read && <span className="sr-only">Unread: </span>}
                          {n.title}
                        </span>
                        {n.message && <span className="mt-0.5 block text-sm leading-5 text-ink-soft">{n.message}</span>}
                        <span className="mt-1 block text-[13px] text-muted">{formatDateTime(n.createdAt)}</span>
                      </span>
                      {!n.read && <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-action" />}
                    </button>
                  </li>
                )
              })}
            </ul>
            <Pagination info={query.data.pagination} onPageChange={setPage} noun="notifications" />
          </div>
        )}
      </Card>
    </>
  )
}
