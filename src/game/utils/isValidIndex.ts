/**
 * True when `index` addresses an element of an array of length `length`: an integer in [0, length).
 * Use this instead of relying on `arr[index]` being undefined, which fails for negative or fractional indices.
 */
export function isValidIndex(index: number, length: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < length;
}
