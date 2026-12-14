import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface PageInfo {
  total: number
  page: number
  limit: number
  pages: number
}

/** 1 2 3 4 5 … 10 style page list */
function pageList(current: number, last: number): (number | 'gap')[] {
  if (last <= 6) return Array.from({ length: last }, (_, i) => i + 1)
  const pages = new Set([1, 2, current - 1, current, current + 1, last])
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

interface PaginationProps {
  info: PageInfo
  onPageChange: (page: number) => void
  noun?: string
}

export function Pagination({ info, onPageChange, noun = 'activity entries' }: PaginationProps) {
  const { page, pages, total, limit } = info
  const shown = Math.min(limit, Math.max(0, total - (page - 1) * limit))
  const btn = 'grid size-9 place-items-center rounded-full text-sm font-medium transition-colors'
  return (
    <div className="flex flex-col items-center justify-between gap-3 px-2 pb-1 pt-4 text-[13px] text-muted sm:flex-row sm:flex-wrap">
      <p>
        Showing {shown} of {total.toLocaleString('en-NG')} {noun}
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button className={cn(btn, 'text-ink hover:bg-gray-50 disabled:text-gray-400')} disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          {/* Phones have no room for a row of page numbers, so they are told where they are instead. */}
          <span className="min-w-[7.5rem] px-1 text-center tabular-nums text-ink sm:hidden">
            Page {page} of {pages}
          </span>
          {pageList(page, pages).map((p, i) =>
            p === 'gap' ? (
              <span key={`gap-${i}`} aria-hidden className="px-1 max-sm:hidden">
                …
              </span>
            ) : (
              <button
                key={p}
                className={cn(btn, 'max-sm:hidden', p === page ? 'bg-ink text-white' : 'text-ink hover:bg-gray-50')}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Page ${p}`}
                onClick={() => onPageChange(p)}
              >
                {p}
              </button>
            ),
          )}
          <button className={cn(btn, 'text-ink hover:bg-gray-50 disabled:text-gray-400')} disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </nav>
      )}
    </div>
  )
}
