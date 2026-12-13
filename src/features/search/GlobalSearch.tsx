import { useId, useRef, useState, type KeyboardEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeftRight, Bell, FileText, Landmark, LayoutGrid, Loader2, Percent, Search, ShieldCheck, UserRound, Wallet, X, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { TransactionDetailModal } from '@/features/transactions/TransactionDetailModal'
import { cn } from '@/lib/cn'
import { MIN_QUERY, type ResultKind, type SearchResult } from './results'
import { useSearchResults } from './useSearchResults'

const ICONS: Record<ResultKind, LucideIcon> = { page: FileText, transaction: ArrowLeftRight, wallet: Wallet, beneficiary: Landmark, rule: Percent }
/** Pages wear the same marks as the navigation. */
const PAGE_ICONS: Record<string, LucideIcon> = { '/dashboard': LayoutGrid, '/transactions': ArrowLeftRight, '/destinations': Wallet, '/split-rules': Percent, '/notifications': Bell, '/settings': UserRound, '/kyc': ShieldCheck }

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Search from anywhere: the header icon, or Ctrl/⌘ K. */
export default function GlobalSearch({ open, onOpenChange }: Props) {
  const [transactionId, setTransactionId] = useState<string | null>(null)
  // There is no Dialog.Trigger here, so remember where focus was to hand it back.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[4px] data-[state=open]:animate-[fade_100ms_ease-out]" />
          <Dialog.Content
            className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-surface shadow-modal outline-none data-[state=open]:animate-[fade_100ms_ease-out] sm:inset-x-0 sm:bottom-auto sm:top-[10vh] sm:mx-auto sm:max-h-[70vh] sm:w-[calc(100%-2rem)] sm:max-w-[600px] sm:rounded-modal"
            onOpenAutoFocus={() => {
              opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault()
              if (opener.current?.isConnected) opener.current.focus()
            }}
          >
            <Dialog.Title className="sr-only">Search Paysplit</Dialog.Title>
            <Dialog.Description className="sr-only">Find pages, transactions, wallets, beneficiaries and split rules.</Dialog.Description>
            <Panel
              onPick={(result) => {
                onOpenChange(false)
                if (result.transactionId) setTransactionId(result.transactionId)
              }}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <TransactionDetailModal id={transactionId} onClose={() => setTransactionId(null)} />
    </>
  )
}

/** The field and its list. Mounted only while the dialog is open, so it starts empty each time. */
function Panel({ onPick }: { onPick: (result: SearchResult) => void }) {
  const navigate = useNavigate()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const { results, searching, failed } = useSearchResults(query)
  const active = Math.max(0, results.findIndex((r) => r.id === activeId))
  const optionId = (result: SearchResult) => `${listId}-${result.id}`

  const pick = (result: SearchResult) => {
    onPick(result)
    if (result.to) navigate(result.to)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (results[active]) pick(results[active])
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    if (!results.length) return
    const next = results[(active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length]
    setActiveId(next.id)
    document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest' })
  }

  const groups = [...new Set(results.map((r) => r.group))]
  const nothing = !results.length && !searching

  return (
    <>
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 sm:px-4">
        <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line px-3.5 transition-[border-color,box-shadow] focus-within:border-primary-600 focus-within:shadow-[0_0_0_4px_rgb(10_122_197/0.14)]">
          <Search className="size-4 shrink-0 text-muted" aria-hidden />
          <input
            role="combobox"
            aria-label="Search Paysplit"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results[active] ? optionId(results[active]) : undefined}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder="Search Paysplit"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveId(null)
            }}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted sm:text-sm"
          />
          {searching && <Loader2 className="size-4 shrink-0 animate-spin text-muted" aria-hidden />}
        </div>
        <Dialog.Close aria-label="Close search" className="grid size-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-gray-50">
          <X className="size-5" aria-hidden />
        </Dialog.Close>
      </div>

      <p role="status" className="sr-only">
        {searching ? 'Searching' : `${results.length} result${results.length === 1 ? '' : 's'}`}
      </p>

      <div tabIndex={0} className="min-h-0 flex-1 overflow-y-auto p-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary-700">
        {failed && <p className="px-3 py-2 text-[13px] text-danger-ink">Some results couldn&apos;t be loaded. Try again in a moment.</p>}
        {nothing && <p className="px-3 py-10 text-center text-sm text-muted">No results for “{query.trim()}”.</p>}
        <div id={listId} role="listbox" aria-label="Results">
          {groups.map((group) => (
            <div key={group} role="group" aria-label={group}>
              <p aria-hidden className="px-3 pb-1 pt-2.5 text-xs font-medium text-muted">
                {group}
              </p>
              {results
                .filter((r) => r.group === group)
                .map((result) => {
                  const Icon = (result.kind === 'page' && result.to && PAGE_ICONS[result.to]) || ICONS[result.kind]
                  const selected = results[active]?.id === result.id
                  return (
                    // Focus stays in the field (aria-activedescendant), which also handles the keys.
                    <div
                      key={result.id}
                      id={optionId(result)}
                      role="option"
                      aria-selected={selected}
                      onClick={() => pick(result)}
                      onMouseMove={() => setActiveId(result.id)}
                      className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2', selected && 'bg-primary-50')}
                    >
                      <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-lg', selected ? 'bg-surface text-action-ink' : 'bg-gray-50 text-ink-soft')}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{result.title}</span>
                        {result.detail && <span className="block truncate text-xs text-muted">{result.detail}</span>}
                      </span>
                      {result.trailing && <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{result.trailing}</span>}
                    </div>
                  )
                })}
            </div>
          ))}
        </div>
        {query.trim().length < MIN_QUERY && <p className="px-3 pb-1 pt-3 text-xs text-muted">Type at least two letters to search your transactions, wallets, beneficiaries and rules.</p>}
      </div>
    </>
  )
}
