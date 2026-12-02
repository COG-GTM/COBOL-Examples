// Helpers that mimic how GnuCOBOL stores and DISPLAYs fixed-width fields.

/** PIC X(length): left-justified, padded with spaces, truncated on the right. */
export function picX(value: string, length: number): string {
  return value.length >= length ? value.slice(0, length) : value.padEnd(length, ' ')
}

/** Unsigned PIC 9(digits) DISPLAY: drops the sign and fraction, keeps the low-order digits, zero-fills. */
export function pic9(value: number, digits: number): string {
  const integer = Math.trunc(Math.abs(value)) % 10 ** digits
  return String(integer).padStart(digits, '0')
}
