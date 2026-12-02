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
    ['2.5 DB', -2.5],
    ['2.5cr', -2.5],
    ['2.5+', 2.5],
  ])('reads %j as %d', (text, value) => {
    expect(numval(text)).toBe(value)
  })

  it.each(['', '1,000', '1e3', '- 1 -', '1.2.3', '$5'])('returns 0 for %j', (text) => {
    expect(numval(text)).toBe(0)
  })
})

describe('displayComp2', () => {
  it('prints integers and decimals without padding and exponents with E', () => {
    expect(displayComp2(19999999998)).toBe('19999999998')
    expect(displayComp2(5.75)).toBe('5.75')
    expect(displayComp2(1e-9)).toBe('1E-9')
  })
})
