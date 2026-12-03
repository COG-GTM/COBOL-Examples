import { DEFAULT_RECORD, generateJson, run } from './logic.ts'

// GnuCOBOL 3.1.2 here is built without a JSON library, so this is the output in the example's README
// (GnuCOBOL with json-c 0.15). Edge cases follow libcob/mlio.c (trailing-space trim) and json-c escaping.
it('prints the README output for the program as written', () => {
  expect(run(DEFAULT_RECORD)).toEqual([
    'JSON document successfully generated.',
    'Generated JSON for record: Test Name Test Value          true ',
    '----------------------------',
    '{"ws-record":{"name":"Test Name","value":"Test Value","ws-record-blank":" ","enabled":"true"}}',
    '----------------------------',
    'JSON output character count: 0094',
    'Done.',
  ])
})

it('keeps leading spaces, trims trailing ones and leaves one space for a blank field', () => {
  expect(generateJson({ name: '  a', value: '', blank: 'x', enabled: false })).toBe(
    '{"ws-record":{"name":"  a","value":" ","ws-record-blank":"x","enabled":"false"}}',
  )
})

it('escapes quotes, backslashes and slashes like json-c', () => {
  expect(generateJson({ ...DEFAULT_RECORD, name: 'a"b\\c/d' })).toContain('"name":"a\\"b\\\\c\\/d"')
})

it('truncates each field to its PIC X size', () => {
  const lines = run({ ...DEFAULT_RECORD, name: '12345678901234' })
  expect(lines[3]).toContain('"name":"1234567890"')
  expect(lines[5]).toBe('JSON output character count: 0095')
})

it('escapes control characters', () => {
  expect(generateJson({ ...DEFAULT_RECORD, name: 'a\tb\u0001' })).toContain('"name":"a\\tb\\u0001"')
})

it('trims padding after content that ends in a line separator', () => {
  expect(generateJson({ ...DEFAULT_RECORD, name: 'a\u2028' })).toContain('"name":"a\u2028"')
})
