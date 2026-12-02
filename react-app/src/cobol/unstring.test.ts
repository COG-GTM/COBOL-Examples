import { unstring } from './unstring.ts'

describe('unstring', () => {
  it('splits on a single delimiter and reports overflow when data is left', () => {
    expect(unstring('a b c', [{ value: ' ' }], 2)).toEqual({
      fields: [
        { value: 'a', delimiter: ' ', count: 1 },
        { value: 'b', delimiter: ' ', count: 1 },
      ],
      pointer: 5,
      overflow: true,
    })
  })

  it('yields empty fields between repeated delimiters unless ALL is used', () => {
    expect(unstring('a,,b', [{ value: ',' }], 3).fields.map((f) => f.value)).toEqual(['a', '', 'b'])
    expect(unstring('a,,b', [{ value: ',', all: true }], 3).fields.map((f) => f.value)).toEqual(['a', 'b'])
  })

  it('picks the delimiter found first and supports multi-character delimiters', () => {
    const result = unstring('x--y|z', [{ value: '|' }, { value: '--' }], 3)
    expect(result.fields.map((f) => [f.value, f.delimiter])).toEqual([
      ['x', '--'],
      ['y', '|'],
      ['z', null],
    ])
    expect(result).toMatchObject({ pointer: 7, overflow: false })
  })

  it('starts at the pointer and overflows without filling anything when it is out of range', () => {
    expect(unstring('ab cd', [{ value: ' ' }], 1, 4).fields[0].value).toBe('cd')
    expect(unstring('ab', [{ value: ' ' }], 1, 3)).toEqual({ fields: [], pointer: 3, overflow: true })
    expect(unstring('ab', [{ value: ' ' }], 1, 0).overflow).toBe(true)
  })
})
