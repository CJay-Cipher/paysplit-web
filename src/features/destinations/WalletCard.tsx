import { createElement, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import { categoryIcon } from './category-icon'
import { GoalBar } from './GoalBar'
import type { Wallet } from './types'

export const DEFAULT_ACCENT = '#4BA3F2'

/** `footer` replaces the way into the wallet, for places that only show it. */
export function WalletCard({ wallet, footer }: { wallet: Wallet; footer?: ReactNode }) {
  const hex = wallet.accentHex ?? DEFAULT_ACCENT
  return (
    <article
      className={cn('relative flex flex-col gap-4 rounded-[1.5rem] border p-4 sm:p-5', footer === undefined && 'transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-lift')}
      style={{ backgroundImage: `linear-gradient(180deg, ${hex}24 0%, ${hex}0d 60%, ${hex}03 100%)`, borderColor: `${hex}33` }}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white shadow-sm" style={{ backgroundColor: hex }}>
          {createElement(categoryIcon(wallet.categoryName), { className: 'size-5', 'aria-hidden': true })}
        </span>
        <div className="min-w-0 flex-1 basis-24">
          <h2 className="truncate text-[15px] font-semibold text-ink">{wallet.name}</h2>
          <p className="truncate text-[13px] text-ink-soft">{wallet.categoryName ?? 'Uncategorised'}</p>
        </div>
        <p className="ml-auto font-display text-[22px] font-semibold tracking-tight text-ink max-[359px]:w-full">
          <span className="sr-only">Balance </span>
          {formatKobo(wallet.balance)}
        </p>
      </div>

      {wallet.target !== null && wallet.progress !== null ? (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px] text-ink-soft">
            <span>Target: {formatKobo(wallet.target)}</span>
            <span className="font-semibold text-ink">{wallet.progress}%</span>
          </div>
          <GoalBar value={wallet.progress} label={`${wallet.name} progress to target`} />
        </div>
      ) : (
        <p className="text-[13px] text-ink-soft">No targeted amount</p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-dashed border-ink/10 pt-3 text-[13px]">
        <span className="text-ink-soft">{wallet.createdAt ? `Created: ${formatDate(wallet.createdAt)}` : ''}</span>
        {footer === undefined ? (
          // The link stretches over the card, so a tap anywhere on it opens the wallet.
          <Link
            to={`/destinations/wallets/${wallet.id}`}
            aria-label={`View wallet, ${wallet.name}`}
            className="inline-flex items-center gap-1 font-semibold text-ink after:absolute after:inset-0 after:rounded-[1.5rem] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-solid focus-visible:after:outline-action"
          >
            View wallet <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        ) : (
          footer
        )}
      </div>
    </article>
  )
}
