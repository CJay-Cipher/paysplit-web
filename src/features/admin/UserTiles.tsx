import { Fit, StatTile } from './StatTile'
import { userFigures, userListPath, type Verification } from './userFigures'
import type { Overview } from './types'

interface Props {
  overview: Overview
  /** On Manage Users the tiles filter the list underneath instead of leading away */
  onPick?: (verification: Verification) => void
  lastClassName?: string
}

/** Total, verified and waiting: the three user figures, as tiles of the grid they are placed in. */
export function UserTiles({ overview, onPick, lastClassName }: Props) {
  const tiles = userFigures(overview)
  const open = (verification: Verification) => (onPick ? { onClick: () => onPick(verification) } : { to: userListPath(verification) })
  const { rate } = tiles.verified
  return (
    <>
      <StatTile {...open('all')} {...tiles.total} aside={onPick ? undefined : 'View all'} />
      <StatTile
        {...open('verified')}
        label={tiles.verified.label}
        value={tiles.verified.value}
        hint={rate === null ? 'Identity confirmed' : <Fit full={`${rate}% verification rate`} short={`${rate}% verified`} />}
      />
      <StatTile {...open('unverified')} {...tiles.pending} className={lastClassName} />
    </>
  )
}
