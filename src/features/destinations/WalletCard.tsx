import { ArrowRight, Wallet as WalletIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate } from '@/lib/format'
import { formatKobo } from '@/lib/money'
import type { Wallet } from './types'

export const DEFAULT_ACCENT = '#4BA3F2'

export function WalletCard({ wallet }: { wallet: Wallet }) {
  const hex = wallet.accentHex ?? DEFAULT_ACCENT
  return (
    <article
      className="flex flex-col gap-3 rounded-[1.5rem] border p-3.5 shadow-card transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-lift sm:gap-4 sm:p-5"
      style={{ backgroundColor: `${hex}14`, borderColor: `${hex}40` }}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full sm:size-11" style={{ backgroundColor: `${hex}26`, color: hex }}>
          <WalletIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold text-ink sm:text-base">{wallet.name}</h2>
          <p className="truncate text-[13px] text-ink-soft">{wallet.categoryName ?? 'Uncategorised'}</p>
        </div>
      </div>

      <div>
        <p className="text-[13px] text-ink-soft">Balance</p>
        <p className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{formatKobo(wallet.balance)}</p>
      </div>

      {wallet.target !== null && wallet.progress !== null ? (
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[13px] text-ink-soft">
            <span>Target {formatKobo(wallet.target)}</span>
            <span className="font-medium text-ink">{wallet.progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={`${wallet.name} progress to target`}
            aria-valuenow={wallet.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-white/80"
          >
            <div className="h-full rounded-full transition-[width] duration-400 ease-out" style={{ width: `${wallet.progress}%`, backgroundImage: `linear-gradient(90deg, ${hex}b3, ${hex})` }} />
          </div>
        </div>
      ) : (
        <p className="text-[13px] text-ink-soft">No targeted amount</p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-1 text-[13px]">
        <span className="text-ink-soft">{wallet.createdAt ? `Created ${formatDate(wallet.createdAt)}` : ''}</span>
        <Link
          to={`/destinations/wallets/${wallet.id}`}
          aria-label={`View wallet, ${wallet.name}`}
          className="inline-flex items-center gap-1 font-medium text-ink underline-offset-2 hover:underline"
        >
          View wallet <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </article>
  )
}
