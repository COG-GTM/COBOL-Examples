// COBOL intrinsic FUNCTIONs as GnuCOBOL evaluates them.

export type TrimMode = 'both' | 'leading' | 'trailing'

/** FUNCTION TRIM(value [LEADING|TRAILING]): removes spaces only; an all-space value trims to ''. */
export function trim(value: string, mode: TrimMode = 'both'): string {
  if (mode === 'leading') return value.replace(/^ +/, '')
  if (mode === 'trailing') return value.replace(/ +$/, '')
  return value.replace(/^ +| +$/g, '')
}

/** cob_check_numval from GnuCOBOL 3.1.2 (no currency): whether NUMVAL accepts the field. */
function isValidNumval(field: string): boolean {
  let n = 0
  let sign = false
  for (; n < field.length; n++) {
    const c = field[n]
    if (c === ' ') continue
    if (c !== '+' && c !== '-') break
    if (sign) return false
    sign = true
  }
  if (n === field.length || !/[\d.]/.test(field[n])) return false
  let digits = 0
  let point = false
  let space = false
  for (; n < field.length; n++) {
    const c = field[n]
    if (/\d/.test(c)) {
      if (++digits > 38 || space) return false
    } else if (c === '.') {
      if (point || space) return false
      point = true
    } else if (c === ' ') {
      space = true
    } else if (c === '+' || c === '-' || c === 'C' || c === 'D') {
      if (sign) return false
      if (c === 'C' || c === 'D') {
        if (field[n + 1] !== (c === 'C' ? 'R' : 'B')) return false
        n++
      }
      sign = true
    } else {
      return false
    }
  }
  return digits > 0
}

/**
 * FUNCTION NUMVAL of a whole field as an exact decimal string, following GnuCOBOL 3.1.2:
 * '-12.5', '12.5-', '1-2' and '12.5 CR' are negative, but a CR or DB in the field's last two
 * bytes is ignored. Invalid fields (commas, letters, exponents, lowercase cr/db) give '0'.
 */
export function numvalDecimal(field: string): string {
  if (!isValidNumval(field)) return '0'
  let digits = ''
  let scale = 0
  let point = false
  let negative = false
  for (let i = 0; i < field.length; i++) {
    const c = field[i]
    if (i + 2 < field.length && /^(?:CR|DB)/.test(field.slice(i, i + 2))) {
      negative = true
      break
    }
    if (c === '-') negative = true
    else if (c === '.') point = true
    else if (/\d/.test(c)) {
      digits += c
      if (point) scale++
    }
  }
  const integer = digits.slice(0, digits.length - scale).replace(/^0+/, '') || '0'
  const fraction = digits.slice(digits.length - scale)
  const value = fraction ? `${integer}.${fraction}` : integer
  return negative && /[1-9]/.test(value) ? `-${value}` : value
}

/** FUNCTION NUMVAL of a whole field as a number; see numvalDecimal. */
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
