// COBOL intrinsic FUNCTIONs as GnuCOBOL evaluates them.

export type TrimMode = 'both' | 'leading' | 'trailing'

/** FUNCTION TRIM(value [LEADING|TRAILING]): removes spaces only; an all-space value trims to ''. */
export function trim(value: string, mode: TrimMode = 'both'): string {
  if (mode === 'leading') return value.replace(/^ +/, '')
  if (mode === 'trailing') return value.replace(/ +$/, '')
  return value.replace(/^ +| +$/g, '')
}

const NUMVAL_FORMAT = /^ *(?:([+-]) *)?(\d+(?:\.\d*)?|\.\d+) *(?:([+-]|CR|DB) *)?$/i

/** FUNCTION NUMVAL: '  -12.5', '12.5-', '12.5 CR'. Anything else (commas, letters, exponents) is 0. */
export function numval(text: string): number {
  const match = NUMVAL_FORMAT.exec(text)
  if (!match) return 0
  const [, leadingSign, digits, trailingSign] = match
  if (leadingSign && trailingSign) return 0
  const negative = leadingSign === '-' || (trailingSign !== undefined && trailingSign !== '+')
  const value = Number(digits)
  return negative && value !== 0 ? -value : value
}

/** DISPLAY of a COMP-2 (double) field: C's %.16G, with one leading zero dropped from the exponent. */
export function displayComp2(value: number): string {
  if (value === 0) return '0'
  const [mantissa, exponentText] = value.toExponential(15).split('e')
  const exponent = Number(exponentText)
  const stripZeros = (digits: string) => (digits.includes('.') ? digits.replace(/\.?0+$/, '') : digits)
  if (exponent < -4 || exponent >= 16) {
    const sign = exponent < 0 ? '-' : '+'
    return `${stripZeros(mantissa)}E${sign}${String(Math.abs(exponent))}`
  }
  return stripZeros(value.toFixed(15 - exponent))
}
