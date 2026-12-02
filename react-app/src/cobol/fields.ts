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

/** ACCEPT into unsigned PIC 9(digits): reads the first `digits` characters and keeps the leading digits. */
export function acceptPic9(input: string, digits: number): number {
  const text = input.slice(0, digits).trimStart().replace(/^[+-]/, '')
  const leading = /^\d*/.exec(text)?.[0] ?? ''
  return leading === '' ? 0 : Number(leading)
}

/** ACCEPT into PIC X(length) JUSTIFIED RIGHT: trailing spaces dropped, right-aligned, left-truncated. */
export function acceptJustifiedRight(input: string, length: number): string {
  const text = input.trimEnd()
  return text.length >= length ? text.slice(-length) : text.padStart(length, ' ')
}

/** The IS NUMERIC class test on alphanumeric data: every character is a digit. */
export function isNumeric(value: string): boolean {
  return /^\d*$/.test(value)
}
