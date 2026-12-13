import type { CSSProperties } from 'react'

/** How long an animated piece waits after its card starts playing (read by the `.play` styles). */
export const after = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/** True while one of the card's own animations is still going. */
const busy = (node: HTMLElement) =>
  node.getAnimations?.({ subtree: true }).some((a) => (a as CSSAnimation).animationName?.startsWith('play-') && a.playState === 'running') ?? false

/** A ref for a section's heading block: its lines ease in the first time it is reached, and stay. */
export function enterOnce(node: HTMLElement | null) {
  if (!node || typeof IntersectionObserver === 'undefined') return
  node.dataset.enter = 'wait'
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      node.dataset.enter = 'in'
      observer.disconnect()
    },
    // a little way up from the bottom edge, so it happens where it can be seen
    { rootMargin: '0px 0px -10% 0px' },
  )
  observer.observe(node)
  return () => observer.disconnect()
}

/**
 * A ref for a card with a drawing in it: its `.play` pieces animate when it scrolls into view,
 * again when it comes back, and again when a mouse moves onto it. Once each time, never on a loop.
 */
export function playInView(node: HTMLElement | null) {
  // without the observer nothing is ever hidden, so the drawing simply shows as it is
  if (!node || typeof IntersectionObserver === 'undefined') return
  node.dataset.watch = ''
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio >= 0.3) node.dataset.play = ''
      else if (!entry.isIntersecting) delete node.dataset.play
    },
    { threshold: [0, 0.3] },
  )
  observer.observe(node)

  const replay = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || busy(node)) return
    delete node.dataset.play
    void node.offsetWidth // lets the browser notice the removal, so the animations start over
    node.dataset.play = ''
  }
  node.addEventListener('pointerenter', replay)

  return () => {
    observer.disconnect()
    node.removeEventListener('pointerenter', replay)
  }
}
