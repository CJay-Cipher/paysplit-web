import { useEffect, useState } from 'react'
import { Banknote, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { SearchDialog, SearchPanel, type SearchOption } from '@/components/ui/SearchDialog'
import { useAdminUsers } from './api'
import { adminLinks } from './nav'

const MIN_QUERY = 2

type Option = SearchOption & { to: string }

const PAGES: Option[] = [...adminLinks, { to: '/admin/overview/payments', label: 'Salary payments', icon: Banknote }].map((link) => ({
  id: `page-${link.to}`,
  group: 'Pages',
  title: link.label,
  to: link.to,
  icon: link.icon,
}))

/** People matching what is typed (asked for after a pause), then the admin pages. */
function useResults(query: string) {
  const text = query.trim()
  const [asked, setAsked] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setAsked(text), 300)
    return () => window.clearTimeout(timer)
  }, [text])

  const current = asked === text
  const enabled = current && asked.length >= MIN_QUERY
  const users = useAdminUsers({ page: 1, limit: 6, search: asked }, enabled)
  const people: Option[] =
    enabled && !users.isPlaceholderData
      ? (users.data?.items ?? []).map((u) => ({
          id: `user-${u.id}`,
          group: 'Users',
          title: u.name,
          detail: [u.email, u.verified ? null : 'Unverified'].filter(Boolean).join(' · '),
          to: `/admin/users/${u.id}`,
          icon: UserRound,
        }))
      : []
  const pages = PAGES.filter((p) => p.title.toLowerCase().includes(text.toLowerCase()))
  return {
    results: [...people, ...pages],
    searching: text.length >= MIN_QUERY && (!current || users.isFetching),
    failed: enabled && users.isError,
  }
}

/** Mounted only while the dialog is open, so it starts empty each time. */
function Panel({ onPick }: { onPick: (to: string) => void }) {
  const [query, setQuery] = useState('')
  const { results, searching, failed } = useResults(query)
  return (
    <SearchPanel
      label="Search users and pages"
      query={query}
      onQueryChange={setQuery}
      results={results}
      searching={searching}
      failed={failed}
      hint={query.trim().length < MIN_QUERY ? 'Type at least two letters to find a user by name or email.' : undefined}
      onPick={(result) => onPick(result.to)}
    />
  )
}

/** The admin header's search: the search icon, or Ctrl/⌘ K. */
export function AdminSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  return (
    <SearchDialog open={open} onOpenChange={onOpenChange} title="Search the admin dashboard" description="Find users and admin pages.">
      <Panel
        onPick={(to) => {
          onOpenChange(false)
          navigate(to)
        }}
      />
    </SearchDialog>
  )
}
