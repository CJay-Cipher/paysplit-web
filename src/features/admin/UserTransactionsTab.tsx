import { useState } from 'react'
import { LedgerTray } from '@/components/ui/LedgerTray'
import { SearchBox } from '@/components/ui/SearchBox'
import { Segmented } from '@/components/ui/Tabs'
import { LedgerTable } from '@/features/transactions/LedgerTable'
import { AdminTransactionModal } from './AdminTransactionModal'
import { useAdminTransactions } from './api'

type Type = 'all' | 'wallet' | 'beneficiary' | 'salary'

const TYPES: { value: Type; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'beneficiary', label: 'Beneficiary' },
  { value: 'salary', label: 'Salary' },
]

export function UserTransactionsTab({ userId }: { userId: string }) {
  const [type, setType] = useState<Type>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const query = useAdminTransactions(userId, { page, type, search })
  const filtered = type !== 'all' || search !== ''
  return (
    <LedgerTray
      title="Financial Activity"
      tools={
        <>
          <SearchBox
            label="Search transactions"
            placeholder="Search"
            className="sm:w-56"
            onSearch={(value) => {
              setSearch(value)
              setPage(1)
            }}
          />
          <Segmented
            label="Transaction type"
            size="sm"
            fill
            className="border border-line"
            value={type}
            onValueChange={(value) => {
              setType(value)
              setPage(1)
            }}
            items={TYPES}
          />
        </>
      }
    >
      <LedgerTable
        query={query}
        onPageChange={setPage}
        onSelect={(item) => setOpen(item.reference ?? item.id)}
        emptyTitle={filtered ? 'No matching transactions' : 'No transactions yet'}
        emptyDescription={filtered ? 'Try another search or filter.' : 'Salary and split activity appears here.'}
        noun="transactions"
      />
      <AdminTransactionModal userId={userId} reference={open} onClose={() => setOpen(null)} />
    </LedgerTray>
  )
}
