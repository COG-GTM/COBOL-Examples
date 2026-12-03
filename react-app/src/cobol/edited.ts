// Numeric-edited pictures (kept apart from fields.ts so independent ports don't collide on it).

/** Zero-suppressed edited PIC Z..Z9 (for example ZZ9): leading zeros become spaces, the last digit stays. */
export function picZ(value: number, digits: number): string {
  return String(Math.trunc(Math.abs(value)) % 10 ** digits).padStart(digits, ' ')
}
