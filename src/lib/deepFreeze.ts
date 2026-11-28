/**
 * Freezes a plain-data value and every object or array reachable from it.
 * Only pass values the caller owns (e.g. a fresh copy): freezing shared state would
 * make later in-place writes by its owner throw in strict mode.
 */
export function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const key of Object.keys(value)) {
    deepFreeze((value as Record<string, unknown>)[key]);
  }
  return value;
}
