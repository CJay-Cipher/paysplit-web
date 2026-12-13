import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Props {
  name: string
  back: { to: string; label: string }
  badge?: ReactNode
  actions?: ReactNode
}

/** The heading inside a wallet's or recipient's panel: back arrow and name, with its actions across. */
export function DetailHeading({ name, back, badge, actions }: Props) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-2">
        <Link to={back.to} aria-label={back.label} className="grid size-10 shrink-0 place-items-center rounded-full text-ink hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-solid">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h2 className="min-w-0 truncate font-display text-lg font-bold text-ink sm:text-xl">{name}</h2>
        {badge}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}
