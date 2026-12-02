import { acceptJustifiedRight, isNumeric, picX } from '../../cobol/fields.ts'
import { trim } from '../../cobol/intrinsics.ts'

export const PROMPTS = [
  '(plain) Enter a value: ',
  '(right justify, zero fill) Enter another value: ',
  '(trim) Enter a third value: ',
] as const

const verdict = (value: string) => `${value} ${isNumeric(value) ? 'is numeric!' : 'is not numeric.'}`

/** is_numeric.cbl given its three ACCEPTed values. Each prompt is shown with what was typed. */
export function run(plain: string, zeroFill: string, trimmed: string): string[] {
  const justified = acceptJustifiedRight(zeroFill, 10).replace(/^ +/, (spaces) => '0'.repeat(spaces.length))
  return [
    PROMPTS[0] + plain,
    verdict(picX(plain, 10)),
    PROMPTS[1] + zeroFill,
    verdict(justified),
    PROMPTS[2] + trimmed,
    verdict(trim(picX(trimmed, 10))),
  ]
}
