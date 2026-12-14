import type { ReactNode } from 'react'

/** A name with the email under it, as the admin tables list people. */
export function PersonCell({ name, email }: { name: ReactNode; email: string | null }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-medium text-ink">{name}</p>
      {email && <p className="truncate text-xs text-muted">{email}</p>}
    </div>
  )
}
