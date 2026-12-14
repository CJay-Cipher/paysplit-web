import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'

export interface SkeletonCell {
  /** What the real cell holds, which sets the placeholder's shape */
  shape: 'person' | 'text' | 'pill' | 'amount' | 'button' | 'actions'
  /** The real cell's side padding, width and show or hide classes */
  className: string
  /** About as wide as the real value, so the columns do not move when it arrives (not for people or buttons) */
  width?: string
  /** A small icon leads the real cell on wide screens */
  mark?: boolean
}

interface Props {
  label: string
  /** The table's own heading row, so the columns are the real ones */
  head: ReactNode
  /** One per column, in order */
  cells: SkeletonCell[]
  /** The width from which the table shows; below it each row is stacked, as the real ones are */
  from: 'sm' | 'md'
  fixed?: boolean
  rows?: number
  /** The real rows' top and bottom padding on the table */
  rowClass: string
  /** The stacked row: lines of text, what sits to their right, and whether a button has its own line */
  stacked: { lines: 2 | 3; aside?: 'pair' | 'pill'; action?: boolean }
}

function Placeholder({ cell }: { cell: SkeletonCell }) {
  if (cell.shape === 'person') {
    return (
      <div className="flex items-center gap-3">
        {cell.mark && <Skeleton className="size-[18px] shrink-0 rounded-full max-lg:hidden" />}
        <div className="flex h-9 flex-col justify-center gap-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-36 max-w-full" />
        </div>
      </div>
    )
  }
  if (cell.shape === 'pill') return <Skeleton className={cn('h-6 rounded-full', cell.width ?? 'w-20')} />
  if (cell.shape === 'button') return <Skeleton className="ml-auto size-9 rounded-full" />
  if (cell.shape === 'actions') {
    return (
      <div className="flex items-center justify-end gap-2">
        <Skeleton className="h-9 w-[7.5rem] rounded-full" />
        <Skeleton className="size-9 shrink-0 rounded-full" />
      </div>
    )
  }
  return <Skeleton className={cn('h-3.5', cell.width ?? 'w-16', cell.shape === 'amount' && 'ml-auto')} />
}

/** An admin table while it loads: its real headings over placeholder rows, stacked on narrow screens. */
export function TableSkeleton({ label, head, cells, from, fixed, rows = 5, rowClass, stacked }: Props) {
  const list = Array.from({ length: rows }, (_, i) => i)
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <table aria-hidden className={cn('hidden w-full text-left text-sm', from === 'sm' ? 'sm:table' : 'md:table', fixed && 'table-fixed')}>
        {head}
        <tbody>
          {list.map((i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {cells.map((cell, c) => (
                <td key={c} className={cn(rowClass, cell.className)}>
                  <Placeholder cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul aria-hidden className={cn('flex flex-col divide-y divide-line', from === 'sm' ? 'sm:hidden' : 'md:hidden')}>
        {list.map((i) => (
          <li key={i} className="flex flex-col gap-2 px-3 py-3">
            <div className={cn('flex gap-3', stacked.aside === 'pill' ? 'items-start' : 'items-center')}>
              <div className={cn('flex min-w-0 flex-1 flex-col py-0.5', stacked.lines === 3 ? 'gap-1.5' : 'gap-2')}>
                <Skeleton className="h-3.5 w-32 max-w-full" />
                <Skeleton className="h-3 w-44 max-w-full" />
                {stacked.lines === 3 && <Skeleton className="h-3 w-24" />}
              </div>
              {stacked.aside === 'pill' && <Skeleton className="h-5 w-20 shrink-0 rounded-full" />}
              {stacked.aside === 'pair' && (
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              )}
            </div>
            {stacked.action && (
              <div className="flex h-9 items-center justify-between gap-3">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-28 rounded-full" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
