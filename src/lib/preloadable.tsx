import { lazy, useState, type ComponentType } from 'react'

/**
 * `lazy` for a screen that can be fetched ahead of time. React holds a lazy component back for a
 * few hundred milliseconds even when its file is already here; once preloaded, this renders the
 * component directly instead.
 */
export function preloadable(load: () => Promise<{ default: ComponentType }>) {
  let ready: ComponentType | undefined
  const Waiting = lazy(load)
  function Screen() {
    // picked once per mount, so an open screen is never swapped out from under the person
    const [Chosen] = useState(() => ready ?? Waiting)
    return <Chosen />
  }
  return Object.assign(Screen, {
    // a failed fetch is left for the screen itself to try again
    preload: () =>
      load().then(
        (module) => {
          ready = module.default
        },
        () => {},
      ),
  })
}
