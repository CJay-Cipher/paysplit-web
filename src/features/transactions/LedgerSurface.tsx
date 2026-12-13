import type { ReactNode } from 'react'

/** The white sheet a ledger sits on, inside the grey tray of the card. Phones have no tray: rows run edge to edge. */
export function LedgerSurface({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden border-y border-line bg-surface sm:mx-1.5 sm:rounded-2xl sm:border-x">{children}</div>
}
