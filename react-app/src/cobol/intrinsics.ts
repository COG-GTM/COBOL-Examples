// COBOL intrinsic FUNCTIONs as GnuCOBOL evaluates them.

export type TrimMode = 'both' | 'leading' | 'trailing'

/** FUNCTION TRIM(value [LEADING|TRAILING]): removes spaces only; an all-space value trims to ''. */
export function trim(value: string, mode: TrimMode = 'both'): string {
  if (mode === 'leading') return value.replace(/^ +/, '')
  if (mode === 'trailing') return value.replace(/ +$/, '')
  return value.replace(/^ +| +$/g, '')
}

const NUMVAL_FORMAT = /^ *(?:([+-]) *)?(\d+(?:\.\d*)?|\.\d+) *(?:([+-]|CR|DB) *)?$/

/**
 * FUNCTION NUMVAL as an exact decimal string: '  -12.5', '12.5-', '12.5 CR' give '-12.5'.
 * Anything else (commas, letters, exponents, lowercase cr/db) is '0', as in GnuCOBOL 3.1.2.
 */
export function numvalDecimal(text: string): string {
  const match = NUMVAL_FORMAT.exec(text)
  if (!match) return '0'
  const [, leadingSign, digits, trailingSign] = match
  if (leadingSign && trailingSign) return '0'
  const negative = leadingSign === '-' || (trailingSign !== undefined && trailingSign !== '+')
  const [integer, fraction = ''] = digits.split('.')
  const value = `${integer.replace(/^0+(?=\d)/, '') || '0'}${fraction ? `.${fraction}` : ''}`
  return negative && /[1-9]/.test(value) ? `-${value}` : value
}

/** FUNCTION NUMVAL: '  -12.5', '12.5-', '12.5 CR'. Anything else (commas, letters, exponents) is 0. */
export function numval(text: string): number {
  return Number(numvalDecimal(text))
}

/** Exact sum of decimal strings, the way COBOL arithmetic adds before storing the result. */
export function addDecimals(...values: string[]): string {
  const scale = Math.max(0, ...values.map((v) => v.split('.')[1]?.length ?? 0))
  const scaled = (v: string) => {
    const [integer, fraction = ''] = v.replace('-', '').split('.')
    const n = BigInt(integer + fraction.padEnd(scale, '0'))
    return v.startsWith('-') ? -n : n
  }
  const sum = values.reduce((total, v) => total + scaled(v), 0n)
  const digits = (sum < 0n ? -sum : sum).toString().padStart(scale + 1, '0')
  const text = scale ? `${digits.slice(0, -scale)}.${digits.slice(-scale)}` : digits
  return sum < 0n ? `-${text}` : text
}

/** DISPLAY of a COMP-2 (double) field: C's %.16G, with one leading zero dropped from the exponent. */
export function displayComp2(value: number): string {
  if (value === 0) return '0'
  const [mantissa, exponentText] = Math.abs(value).toExponential(15).split('e')
  const exponent = Number(exponentText)
  let digits = mantissa.replace('.', '')
  // toExponential rounds exact ties up; C rounds them to even.
  if (
    Number(digits.at(-1)) % 2 === 1 &&
    isTieBelow(Math.abs(value), BigInt(digits), exponent - 15)
  ) {
    digits = String(BigInt(digits) - 1n)
  }
  const fraction = (text: string) => (text.replace(/0+$/, '') ? `.${text.replace(/0+$/, '')}` : '')
  const sign = value < 0 ? '-' : ''
  if (exponent < -4 || exponent >= 16) {
    return `${sign}${digits[0]}${fraction(digits.slice(1))}E${exponent < 0 ? '-' : '+'}${Math.abs(exponent)}`
  }
  if (exponent < 0) return `${sign}0${fraction('0'.repeat(-exponent - 1) + digits)}`
  return `${sign}${digits.slice(0, exponent + 1)}${fraction(digits.slice(exponent + 1))}`
}

/** Whether `value` (positive) is exactly halfway between (digits - 1) and digits, times 10^power. */
function isTieBelow(value: number, digits: bigint, power: number): boolean {
  const view = new DataView(new ArrayBuffer(8))
  view.setFloat64(0, value)
  const bits = view.getBigUint64(0)
  const biased = Number((bits >> 52n) & 0x7ffn)
  const fractionBits = bits & ((1n << 52n) - 1n)
  const significand = biased ? fractionBits | (1n << 52n) : fractionBits
  const twos = (biased ? biased - 1075 : -1074) + 1
  const pow2 = Math.max(0, -twos)
  const pow10 = Math.max(0, -power)
  const left = significand * 2n ** BigInt(twos + pow2) * 10n ** BigInt(pow10)
  const right = (2n * digits - 1n) * 10n ** BigInt(power + pow10) * 2n ** BigInt(pow2)
  return left === right
}
