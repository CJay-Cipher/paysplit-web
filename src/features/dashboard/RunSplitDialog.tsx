import { useState } from 'react'
import { AlertTriangle, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { ErrorState, FormError, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import { isRaw, obj, str } from '@/lib/loose'
import { formatKobo } from '@/lib/money'
import { useIdentityLocked } from '@/features/kyc/useIdentityLocked'
import { VerifyFirst } from '@/features/kyc/VerifyFirst'
import { useAllRules } from '@/features/rules/api'
import { previewRun } from '@/features/rules/preview'
import type { SplitRule } from '@/features/rules/types'
import { useSplitRun } from '@/features/splits/api'
import { RunBody } from '@/features/splits/SplitRunDetailModal'
import { useRunSplit, useSalaryAccount } from './api'
import { runSplitError } from './errors'

/** The id of the run the API just created, wherever it put it. */
function runIdOf(payload: unknown): string | null {
  if (!isRaw(payload)) return null
  const nested = obj(payload, 'splitRun') ?? obj(payload, 'run') ?? obj(payload, 'data')
  return str(payload, 'splitRunId', 'runId') ?? (nested ? str(nested, 'id') : null) ?? str(payload, 'id')
}

export function RunSplitDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useToast()
  const [runId, setRunId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const done = runId !== null
  const locked = useIdentityLocked()

  const close = (next: boolean) => {
    if (busy) return
    if (!next) setRunId(null)
    onOpenChange(next)
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      size={locked && !done ? 'sm' : 'lg'}
      align="left"
      title={done ? 'Split result' : 'Run split now?'}
      description={done ? 'What happened to each rule.' : locked ? undefined : 'Review what will happen before you confirm.'}
      dismissible={!busy}
    >
      {open && (done ? <Result id={runId} onClose={() => close(false)} /> : locked ? <VerifyFirst action="split your salary" onClose={() => close(false)} /> : <Review busy={busy} setBusy={setBusy} onCancel={() => close(false)} onDone={(id) => {
            if (id) return setRunId(id)
            toast.success('Split complete. Your wallets and recipients have been updated.')
            onOpenChange(false)
          }} onClose={() => onOpenChange(false)} />)}
    </Modal>
  )
}

function Review({ busy, setBusy, onCancel, onDone, onClose }: { busy: boolean; setBusy: (b: boolean) => void; onCancel: () => void; onDone: (id: string | null) => void; onClose: () => void }) {
  const run = useRunSplit()
  const rules = useAllRules()
  const account = useSalaryAccount()
  const [error, setError] = useState<ReturnType<typeof runSplitError> | null>(null)

  // Running reloads the rules and balance before the result shows, so keep what was confirmed.
  const [held, setHeld] = useState<{ rules: SplitRule[]; balance: number } | null>(null)

  const loading = rules.isPending || account.isPending
  const failed = rules.isError || account.isError
  const balance = held?.balance ?? account.data?.balance ?? 0
  const shownRules = held?.rules ?? rules.data
  const preview = shownRules ? previewRun(shownRules, balance) : null
  const skipped = preview?.rows.filter((r) => !r.runs).length ?? 0

  const confirm = async () => {
    setError(null)
    setBusy(true)
    if (rules.data) setHeld({ rules: rules.data, balance })
    try {
      const res = await run.mutateAsync()
      onDone(runIdOf(res))
    } catch (e) {
      setHeld(null)
      setError(runSplitError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {loading ? (
        <div role="status" aria-label="Loading your rules" className="flex flex-col gap-2">
          <Skeleton className="h-16 w-full rounded-[1rem]" />
          <Skeleton className="h-28 w-full rounded-[1rem]" />
        </div>
      ) : failed ? (
        <ErrorState
          error={rules.error ?? account.error}
          title="We couldn't load your rules"
          onRetry={() => {
            void rules.refetch()
            void account.refetch()
          }}
          className="py-6"
        />
      ) : preview && preview.rows.length === 0 ? (
        <p className="rounded-[1rem] bg-panel p-4 text-sm text-ink-soft">
          You have no active split rules yet.{' '}
          <Link to="/split-rules" onClick={onClose} className="font-medium text-action-ink hover:underline">
            Go to split rules
          </Link>
        </p>
      ) : (
        preview && (
          <>
            {/* One line each on phones, side by side from sm, so no label or amount ever wraps. */}
            <dl className="flex flex-col gap-2 rounded-[1rem] bg-panel px-4 py-3 text-sm sm:grid sm:grid-cols-3 sm:gap-3 sm:py-4">
              {(
                [
                  ['In your account', balance],
                  ['To be sent', preview.allocated],
                  ['Left over', preview.remaining],
                ] as const
              ).map(([label, kobo]) => (
                <div key={label} className="flex items-baseline justify-between gap-3 sm:block">
                  <dt className="whitespace-nowrap text-muted">{label}</dt>
                  <dd className="whitespace-nowrap font-semibold tabular-nums text-ink sm:mt-0.5">{formatKobo(kobo)}</dd>
                </div>
              ))}
            </dl>
            <ol aria-label="Rules in the order they run" className="divide-y divide-line rounded-[1rem] border border-line">
              {preview.rows.map((r, i) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="flex min-w-0 items-center gap-3">
                    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-gray-50 text-xs font-semibold text-ink-soft">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{r.name}</span>
                      <span className="block truncate text-[13px] text-muted">{r.destination}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end">
                    <span className="font-semibold tabular-nums text-ink">{formatKobo(r.requested)}</span>
                    {r.runs ? (
                      <span className="inline-flex items-center gap-1 text-[13px] text-success-ink">
                        <Check className="size-3.5" aria-hidden /> Will run
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[13px] text-warning-ink">
                        <AlertTriangle className="size-3.5" aria-hidden /> Skipped, insufficient funds
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <p className="text-[13px] leading-5 text-muted">
              This is an estimate from your current balance. A rule that cannot be paid in full is skipped, never partly paid, and the rest carry on.
              {skipped > 0 && ` ${skipped} ${skipped === 1 ? 'rule' : 'rules'} would be skipped right now.`} Transfers to recipients leave your account straight away and cannot be undone. Money moved into wallets can be moved back.
            </p>
          </>
        )
      )}

      {error && (
        <div>
          <FormError message={error.message} />
          {error.action && (
            <Link to={error.action === 'account' ? '/settings' : '/split-rules'} onClick={onClose} className="mt-2 inline-block text-sm font-medium text-action-ink hover:underline">
              {error.action === 'account' ? 'Check your account details' : 'Go to split rules'}
            </Link>
          )}
        </div>
      )}

      <div className="mt-1 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" size="lg" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button size="lg" loading={busy} disabled={loading || failed || (preview?.rows.length ?? 0) === 0} onClick={() => void confirm()}>
          Run split
        </Button>
      </div>
    </div>
  )
}

function Result({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useSplitRun(id)
  return (
    <div className="flex flex-col gap-4">
      {query.isPending ? (
        <div role="status" aria-label="Loading result" className="flex flex-col gap-3">
          <Skeleton className="h-16 w-full rounded-[1rem]" />
          <Skeleton className="h-32 w-full rounded-[1rem]" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} title="Your split ran, but we couldn't load the result" onRetry={() => void query.refetch()} className="py-6" />
      ) : (
        <RunBody run={query.data} />
      )}
      <div className="flex justify-end">
        <Button size="lg" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  )
}
