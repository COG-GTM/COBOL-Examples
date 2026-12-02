import { pic9, picX } from './fields.ts'

describe('picX', () => {
  it('pads short values with spaces', () => {
    expect(picX('ab', 5)).toBe('ab   ')
  })
  it('truncates long values on the right', () => {
    expect(picX('abcdefg', 3)).toBe('abc')
  })
})

describe('pic9', () => {
  it('zero-fills to the field width', () => {
    expect(pic9(24, 3)).toBe('024')
  })
  it('keeps only the low-order digits and drops sign and fraction', () => {
    expect(pic9(-12345.67, 3)).toBe('345')
  })
})
