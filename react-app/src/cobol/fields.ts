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

/**
 * ACCEPT into unsigned PIC 9(digits), as GnuCOBOL 3.1.2 does it: reads the first `digits` characters,
 * skips one sign and any spaces, tabs or commas between digits, and drops the fraction. Trailing junk is
 * ignored, but junk followed by a digit before any `.` makes the value 0: `1,2` is 12, `1a2` is 0.
 */
export function acceptPic9(input: string, digits: number): number {
  const [, integer, rest] = /^[ \t]*[+-]?[ \t]*([\d \t,]*)(.*)$/s.exec(input.slice(0, digits)) ?? ['', '', '']
  if (/\d/.test(rest.split('.')[0])) return 0
  const kept = integer.replace(/\D/g, '')
  return kept === '' ? 0 : Number(kept)
}

/** ACCEPT into PIC X(length) JUSTIFIED RIGHT: the typed text, trailing spaces included, right-aligned and left-truncated. */
export function acceptJustifiedRight(text: string, length: number): string {
  return text.length >= length ? text.slice(-length) : text.padStart(length, ' ')
}

/** The IS NUMERIC class test on alphanumeric data: every character is a digit. */
export function isNumeric(value: string): boolean {
  return /^\d*$/.test(value)
}
