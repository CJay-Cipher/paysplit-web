/** A finger rather than a mouse: focusing a field there throws the keyboard over half the screen. */
export const isTouch = () => window.matchMedia('(pointer: coarse)').matches
