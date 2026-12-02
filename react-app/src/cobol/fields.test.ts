import { acceptJustifiedRight, acceptPic9, isNumeric, pic9, picX } from './fields.ts'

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

describe('acceptPic9', () => {
  it('reads the leading digits of the first n characters', () => {
    expect(acceptPic9('5', 3)).toBe(5)
    expect(acceptPic9('1234', 3)).toBe(123)
    expect(acceptPic9(' 12', 3)).toBe(12)
    expect(acceptPic9('-5', 3)).toBe(5)
    expect(acceptPic9('1.5', 3)).toBe(1)
    expect(acceptPic9('a12', 3)).toBe(0)
  })
})

describe('acceptJustifiedRight', () => {
  it('right-aligns, dropping trailing spaces and keeping the rightmost characters', () => {
    expect(acceptJustifiedRight('45  ', 5)).toBe('   45')
    expect(acceptJustifiedRight('123456', 5)).toBe('23456')
  })
})

describe('isNumeric', () => {
  it('requires every character to be a digit', () => {
    expect(isNumeric('0123')).toBe(true)
    expect(isNumeric('12 ')).toBe(false)
    expect(isNumeric('-1')).toBe(false)
  })
})
