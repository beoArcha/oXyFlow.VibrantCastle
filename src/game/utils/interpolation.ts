/**
 * Linearly interpolates a coordinate between its previous simulation step value
 * and its current simulation step value using alpha in [0, 1].
 * Falls back to `cur` when `prev` was not initialized (e.g. partial test mocks).
 */
export function interpolateCoord(
  prev: number | undefined,
  cur: number,
  alpha: number
): number {
  if (prev === undefined) return cur;
  return prev + (cur - prev) * alpha;
}
