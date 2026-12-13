import type { ReactNode } from 'react'

interface Props {
  title: string
  /** Search and filters, beside the title when there is room */
  tools?: ReactNode
  children: ReactNode
}

/** The grey tray a table sits in: heading and tools on top, the white sheet below. */
export function LedgerTray({ title, tools, children }: Props) {
  return (
    <section className="overflow-hidden rounded-[1.25rem] border border-line bg-panel pb-1.5">
      <div className="flex flex-col gap-3 p-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-[15px] font-semibold text-ink sm:text-base">{title}</h2>
        {tools && <div className="flex flex-col gap-2 sm:flex-row sm:items-center">{tools}</div>}
      </div>
      {children}
    </section>
  )
}
