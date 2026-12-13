import type { ReactNode } from 'react'

/** The large white panel the design puts a destinations page in. Phones drop it, so nothing is framed twice. */
export function PagePanel({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4 sm:rounded-card sm:border sm:border-line sm:bg-surface sm:p-4 sm:shadow-card">{children}</div>
}
