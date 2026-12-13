import type { ReactNode } from 'react'

/** The white sheet a ledger sits on, inside the grey tray of the card. */
export function LedgerSurface({ children }: { children: ReactNode }) {
  return <div className="mx-1.5 overflow-hidden rounded-2xl border border-line bg-surface">{children}</div>
}
