/** Axis ticks on round naira values (1, 2 or 5 times a power of ten), so the grid reads 0 / 100K / 200K and not 0 / 95K / 190K. */
export function niceTicks(maxKobo: number, count = 4): number[] {
  const maxNaira = Math.max(maxKobo / 100, 1)
  const rough = maxNaira / count
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].find((m) => m * magnitude >= rough) ?? 10) * magnitude
  const top = Math.ceil(maxNaira / step) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 100))
}
