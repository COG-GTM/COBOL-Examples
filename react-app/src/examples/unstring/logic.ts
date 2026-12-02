import { pic9, picX } from '../../cobol/fields.ts'
import { unstring, type UnstringDelimiter } from '../../cobol/unstring.ts'

export interface UnstringInputs {
  /** ws-source-str for examples 1 to 3. */
  words: string
  /** ws-source-str for example 4. */
  singleDelimited: string
  /** ws-source-str for example 5. */
  multiDelimited: string
  /** ws-source-num for example 6, a PIC $999,999.99 field. */
  amount: string
}

export const DEFAULT_INPUTS: UnstringInputs = {
  words: 'Hello World',
  singleDelimited: 'A<B<CD>E%FG!HIJ|KL!MN>OP#QR!ST',
  multiDelimited: 'A<B<CD>EFG!HIJ|KLMN>O',
  amount: '123456.12',
}

const RULE = '================================================='
const DASHES = '-------------------------------------------'
const WS_DELIMITER = '|'

/** MOVE of a numeric literal (`123.45`, `1.25E+3`) to PIC $999,999.99: unsigned, truncated to 6.2 digits. */
export function editDollars(amount: string): string {
  const match = /^\s*[+-]?(\d*)(?:\.(\d*))?(?:E([+-]?\d+))?\s*$/i.exec(amount)
  let [integer, fraction] = [match?.[1] ?? '', match?.[2] ?? '']
  if (match?.[3]) {
    const all = integer + fraction
    // Digits shifted past the 6.2 field are dropped anyway, so clamp huge exponents.
    const point = Math.min(Math.max(integer.length + Number(match[3]), -2), all.length + 6)
    integer = point > 0 ? all.padEnd(point, '0').slice(0, point) : ''
    fraction = point > 0 ? all.slice(point) : '0'.repeat(-point) + all
  }
  const digits = integer.padStart(6, '0').slice(-6) + fraction.padEnd(2, '0').slice(0, 2)
  return `$${digits.slice(0, 3)},${digits.slice(3, 6)}.${digits.slice(6)}`
}

/** DISPLAY of an index (USAGE INDEX) in GnuCOBOL: signed, nine digits. */
function displayIndex(index: number): string {
  return `+${String(index).padStart(9, '0')}`
}

/** MOVE of alphanumeric data to an unsigned PIC 9(digits) field. */
function moveToPic9(value: string, digits: number): string {
  const numeric = value.replace(/\D/g, '')
  return pic9(numeric === '' ? 0 : Number(numeric.slice(-digits)), digits)
}

/** unstring.cbl, with each example's source value replaceable. */
export function run(inputs: UnstringInputs): string[] {
  const out: string[] = []
  const section = (title: string) => out.push(' ', RULE, title, ' ')

  let source = picX(inputs.words, 30)
  let part1 = picX('', 15)
  let part2 = picX('', 15)
  const fill = (values: string[]) => {
    if (values[0] !== undefined) part1 = picX(values[0], 15)
    if (values[1] !== undefined) part2 = picX(values[1], 15)
  }

  section('EX 1 : SIMPLE UNSTRING')
  out.push(`SOURCE STRING: ${source}`)
  fill(unstring(source, [{ value: ' ' }], 2).fields.map((f) => f.value))
  out.push(`PART1: ${part1}`, `PART2: ${part2}`)

  const allSpaces: UnstringDelimiter[] = [{ value: ' ', all: true }]
  let pointer = 1
  section('EX 2 : UNSTRING MULTIPLE TIMES INTO SAME DEST.')
  out.push(`SOURCE STRING: ${source}`)
  for (let i = 0; i < 2; i++) {
    const result = unstring(source, allSpaces, 1, pointer)
    fill(result.fields.map((f) => f.value))
    pointer = result.pointer
    out.push(result.overflow ? 'ERROR: OVERFLOW' : 'Successfully unstrung.')
    out.push(`PART VALUE: ${part1}`, `POINTER: ${pic9(pointer, 5)}`)
  }

  section('EX 3 : UNSTRING INTO EXPLICIT FIELDS')
  out.push(`SOURCE STRING: ${source}`)
  const ex3 = unstring(source, allSpaces, 2, 1)
  fill(ex3.fields.map((f) => f.value))
  pointer = ex3.pointer
  out.push(ex3.overflow ? 'ERROR: OVERFLOW' : 'Successfully unstrung.')
  out.push(`PART1: ${part1}`, `PART2: ${part2}`, `POINTER: ${pic9(pointer, 5)}`)

  out.push(' ', RULE, 'EX 4 : UNSTRING WITH MULTIPLE DELIMITERS ', ' ')
  source = picX(inputs.singleDelimited, 30)
  out.push(`SOURCE STRING: ${source}`)
  const singleDelimiters: UnstringDelimiter[] = [
    { value: '<', all: true },
    { value: '>' },
    { value: '!' },
    { value: WS_DELIMITER },
  ]
  pointer = 1
  let singleFilled = 0
  let single = { value: picX('', 5), delimiter: ' ', count: 0 }
  while (pointer <= source.length) {
    const result = unstring(source, singleDelimiters, 1, pointer)
    pointer = result.pointer
    singleFilled += result.fields.length
    const [field] = result.fields
    if (field) single = { value: picX(field.value, 5), delimiter: picX(field.delimiter ?? '', 1), count: field.count }
    out.push(
      ' ',
      `VALUE: ${single.value}`,
      `DELIMITER: ${single.delimiter}`,
      `CHAR COUNT:${pic9(single.count, 1)}`,
      `CURRENT POINTER: ${pic9(pointer, 5)}`,
      `TOTAL FIELDS FILLED: ${pic9(singleFilled, 2)}`,
      DASHES,
    )
  }

  section('EX 5 : UNSTRING WITH MULTIPLE DELIMITERS INTO MULTIPLE DESTINATIONS')
  source = picX(inputs.multiDelimited, 30)
  out.push(`SOURCE STRING: ${source}`)
  const multi = unstring(
    source,
    [{ value: '<', all: true }, { value: '>', all: true }, { value: '!' }, { value: WS_DELIMITER }],
    6,
  )
  for (let i = 0; i < 6; i++) {
    const field = multi.fields[i]
    out.push(
      ' ',
      `STRING NUMBER: ${displayIndex(i + 1)}`,
      `VALUE: ${picX(field?.value ?? '', 5)}`,
      `DELIMITER: ${picX(field?.delimiter ?? '', 1)}`,
      `CHAR COUNT:${pic9(field?.count ?? 0, 1)}`,
      DASHES,
    )
  }
  out.push('TOTALS: ', `FIELDS FILLED: ${pic9(multi.fields.length, 2)}`)

  out.push(' ', RULE, 'EX 6 : UNSTRING FORMATTED NUMBER', ' ')
  const edited = editDollars(inputs.amount)
  out.push(`SOURCE VALUE: ${edited}`)
  const parts = unstring(edited.slice(1), [{ value: ',' }, { value: '.' }], 3).fields
  for (let i = 0; i < 3; i++) out.push(`PART ${i + 1}: ${moveToPic9(parts[i]?.value ?? '', 3)}`)
  out.push(' ')
  return out
}
