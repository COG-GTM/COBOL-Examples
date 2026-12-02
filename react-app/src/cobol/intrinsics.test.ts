import { displayComp2, numval, trim } from './intrinsics.ts'

describe('trim', () => {
  it('removes spaces from both ends, the leading end or the trailing end', () => {
    expect(trim('  a b  ')).toBe('a b')
    expect(trim('  a b  ', 'leading')).toBe('a b  ')
    expect(trim('  a b  ', 'trailing')).toBe('  a b')
  })

  it('keeps tabs and returns an empty string for all spaces', () => {
    expect(trim('\ta ')).toBe('\ta')
    expect(trim('    ')).toBe('')
  })
})

describe('numval', () => {
  it.each([
    ['42', 42],
    ['  -1.5  ', -1.5],
    ['+ 3', 3],
    ['3.', 3],
    ['2.5 DB  ', -2.5],
    ['2.5CR  ', -2.5],
    ['2.5+', 2.5],
    // Expected values below are GnuCOBOL 3.1.2 output.
    ['2.5CR', 2.5],
    ['1234567 CR', 1234567],
    ['1-2', -12],
    ['1+2', 12],
    ['.5-1', -0.51],
    ['1CR2      ', -1],
  ])('reads %j as %d', (text, value) => {
    expect(numval(text)).toBe(value)
  })

  it.each(['', '1,000', '1e3', '- 1 -', '1.2.3', '$5', '5cr', '5 Db', '1 2', '1-2-3', '-1-2', '1 -2', '-'])('returns 0 for %j', (text) => {
    expect(numval(text)).toBe(0)
  })
})

describe('displayComp2', () => {
  // Expected strings are GnuCOBOL 3 DISPLAY output of the same COMP-2 values.
  it.each([
    [115343360 / 51, '2261634.509803921'],
    [1.2345678901234568e17, '1.234567890123457E+17'],
    [1.2345678901234568e16, '1.234567890123457E+16'],
    [1234567890123456, '1234567890123456'],
    [0.00009999999999999999, '9.999999999999999E-5'],
    [-2.5, '-2.5'],
    [100000, '100000'],
    [0, '0'],
    [9999999999.0078125, '9999999999.007812'],
    [9999999999.0234375, '9999999999.023438'],
    [-9999999999.0078125, '-9999999999.007812'],
  ])('prints %d as %s', (value, expected) => {
    expect(displayComp2(value)).toBe(expected)
  })
})
