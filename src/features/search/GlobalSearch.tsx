import { useState } from 'react'
import { ArrowLeftRight, Bell, FileText, Landmark, LayoutGrid, ShieldCheck, Split, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { SearchDialog, SearchPanel } from '@/components/ui/SearchDialog'
import { TransactionDetailModal } from '@/features/transactions/TransactionDetailModal'
import { MIN_QUERY, type ResultKind, type SearchResult } from './results'
import { useSearchResults } from './useSearchResults'

const ICONS: Record<ResultKind, LucideIcon> = { page: FileText, transaction: ArrowLeftRight, wallet: Wallet, beneficiary: Landmark, rule: Split }
/** Pages wear the same marks as the navigation. */
const PAGE_ICONS: Record<string, LucideIcon> = { '/dashboard': LayoutGrid, '/transactions': ArrowLeftRight, '/destinations': Wallet, '/split-rules': Split, '/notifications': Bell, '/settings': UserRound, '/kyc': ShieldCheck }

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Search from anywhere: the header icon, or Ctrl/⌘ K. */
export default function GlobalSearch({ open, onOpenChange }: Props) {
  const [transactionId, setTransactionId] = useState<string | null>(null)
  return (
    <>
      <SearchDialog open={open} onOpenChange={onOpenChange} title="Search Paysplit" description="Find pages, transactions, wallets, beneficiaries and split rules.">
        <Panel
          onPick={(result) => {
            onOpenChange(false)
            if (result.transactionId) setTransactionId(result.transactionId)
          }}
        />
      </SearchDialog>
      <TransactionDetailModal id={transactionId} onClose={() => setTransactionId(null)} />
    </>
  )
}

/** Mounted only while the dialog is open, so it starts empty each time. */
function Panel({ onPick }: { onPick: (result: SearchResult) => void }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const { results, searching, failed } = useSearchResults(query)
  return (
    <SearchPanel
      label="Search Paysplit"
      query={query}
      onQueryChange={setQuery}
      results={results.map((r) => ({ ...r, icon: (r.kind === 'page' && r.to && PAGE_ICONS[r.to]) || ICONS[r.kind] }))}
      searching={searching}
      failed={failed}
      hint={query.trim().length < MIN_QUERY ? 'Type at least two letters to search your transactions, wallets, beneficiaries and rules.' : undefined}
      onPick={(result) => {
        onPick(result)
        if (result.to) navigate(result.to)
      }}
    />
  )
}
