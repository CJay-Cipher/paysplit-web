import { ArrowRight, Plus, Wallet as WalletIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { formatKobo } from '@/lib/money'
import { DEFAULT_ACCENT } from '@/features/destinations/WalletCard'
import { useWallets } from '@/features/destinations/api'

export function WalletsPanel({ onCreate }: { onCreate: () => void }) {
  const query = useWallets()
  return (
    <Card className="flex flex-col p-3.5 sm:p-6 lg:self-start">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink sm:text-base">Wallets</h2>
        <Link to="/destinations" className="inline-flex items-center gap-1 text-sm font-medium text-action-ink hover:underline">
          View all <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <div className="mt-3 flex-1">
        {query.isPending ? (
          <div role="status" aria-label="Loading wallets" className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 rounded-2xl sm:h-[60px]" />
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} title="We couldn't load your wallets" onRetry={() => void query.refetch()} className="py-8" />
        ) : query.data.length === 0 ? (
          <EmptyState
            icon={WalletIcon}
            title="No wallet yet"
            description="Create a wallet to start setting money aside on every payday."
            className="py-8"
            action={
              <Button size="sm" onClick={onCreate}>
                <Plus className="size-4" aria-hidden /> Create Wallet
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {query.data.slice(0, 5).map((w) => {
              const hex = w.accentHex ?? DEFAULT_ACCENT
              return (
                <li key={w.id}>
                  <Link to={`/destinations/wallets/${w.id}`} className="flex items-center gap-3 rounded-2xl p-2.5 transition-transform hover:translate-x-0.5" style={{ backgroundColor: `${hex}14` }}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl text-white sm:size-10" style={{ backgroundColor: hex }}>
                      <WalletIcon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{w.name}</span>
                      {w.progress !== null ? (
                        <span className="mt-1.5 flex items-center gap-2">
                          <span
                            role="progressbar"
                            aria-label={`${w.name} progress to target`}
                            aria-valuenow={w.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="h-1.5 w-full max-w-[120px] overflow-hidden rounded-full bg-white"
                          >
                            <span className="block h-full rounded-full" style={{ width: `${w.progress}%`, backgroundColor: hex }} />
                          </span>
                          <span className="text-xs text-muted">{w.progress}%</span>
                        </span>
                      ) : (
                        <span className="block truncate text-xs text-muted">No targeted amount</span>
                      )}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-ink">{formatKobo(w.balance)}</span>
                  </Link>
                </li>
              )
            })}
            <li>
              <button type="button" onClick={onCreate} className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-gray-300 text-[13px] font-medium text-action-ink transition-colors hover:border-primary-600 hover:bg-primary-50">
                <Plus className="size-4" aria-hidden /> New wallet
              </button>
            </li>
          </ul>
        )}
      </div>
    </Card>
  )
}
