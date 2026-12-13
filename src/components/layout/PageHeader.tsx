import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

interface PageHeaderProps {
  title: string
  crumbs?: { label: string; to?: string }[]
  actions?: ReactNode
  /** Keep a single small action on the title's line on phones, rather than on a row of its own */
  besideTitle?: boolean
}

export function PageHeader({ title, crumbs, actions, besideTitle }: PageHeaderProps) {
  return (
    <div className={cn('mb-4 flex gap-3 sm:mb-6 sm:gap-4 sm:flex-row sm:items-end sm:justify-between', besideTitle ? 'items-end justify-between' : 'flex-col')}>
      <div>
        <h1 className="font-display text-[22px] font-bold tracking-tight text-ink sm:text-[32px] sm:leading-10">{title}</h1>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mt-1.5">
            <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                  {c.to ? (
                    <Link to={c.to} className="hover:text-ink">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:gap-3">{actions}</div>}
    </div>
  )
}
