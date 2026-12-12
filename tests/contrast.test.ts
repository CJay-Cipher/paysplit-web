import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(import.meta.dirname, '../src/index.css'), 'utf8')

const token = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1] as string

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('design tokens meet WCAG AA (4.5:1) for text', () => {
  it.each([
    ['action', 'white'],
    ['action-hover', 'white'],
    ['ink', 'surface'],
    ['muted', 'surface'],
    ['muted', 'page'],
    ['success-ink', 'success-tint'],
    ['danger-ink', 'danger-tint'],
    ['warning-ink', 'warning-tint'],
  ])('%s on %s', (fg, bg) => {
    const bgHex = bg === 'white' ? '#ffffff' : token(bg)
    expect(token(fg), `${fg} token missing`).toBeTruthy()
    expect(bgHex, `${bg} token missing`).toBeTruthy()
    expect(ratio(token(fg), bgHex)).toBeGreaterThanOrEqual(4.5)
  })
})
