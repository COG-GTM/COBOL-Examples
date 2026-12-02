import gnucobolOutput from './gnucobol-output.txt?raw'
import { DEFAULT_INPUTS, editDollars, run } from './logic.ts'

describe('unstring', () => {
  it('matches the GnuCOBOL output for the original values', () => {
    expect(run(DEFAULT_INPUTS)).toEqual(gnucobolOutput.trimEnd().split(/\r?\n/).concat(' '))
  })

  it('reports overflow when a single word leaves nothing for the second pass', () => {
    const lines = run({ ...DEFAULT_INPUTS, words: 'COBOL' })
    const ex2 = lines.slice(lines.indexOf('EX 2 : UNSTRING MULTIPLE TIMES INTO SAME DEST.'))
    expect(ex2.slice(3, 9)).toEqual([
      'Successfully unstrung.',
      'PART VALUE: COBOL          ',
      'POINTER: 00031',
      'ERROR: OVERFLOW',
      'PART VALUE: COBOL          ',
      'POINTER: 00031',
    ])
  })

  it('leaves unfilled receivers at their initial value', () => {
    const lines = run({ ...DEFAULT_INPUTS, multiDelimited: 'A!B' })
    expect(lines).toContain('FIELDS FILLED: 02')
    expect(lines.filter((line) => line === 'VALUE:      ')).toHaveLength(4)
  })

  it('edits amounts into PIC $999,999.99', () => {
    expect(editDollars('123456.12')).toBe('$123,456.12')
    expect(editDollars('0.29')).toBe('$000,000.29')
    expect(editDollars('-1234567.891')).toBe('$234,567.89')
    expect(editDollars('1.239999999')).toBe('$000,001.23')
    // GnuCOBOL 3.1.2: MOVE 1.25E+3 / 1.239999E-1 / 9.99E+7 TO a PIC $999,999.99 field.
    expect(editDollars('1.25E+3')).toBe('$001,250.00')
    expect(editDollars('1.239999E-1')).toBe('$000,000.12')
    expect(editDollars('9.99E+7')).toBe('$900,000.00')
    expect(editDollars('1E+999999999')).toBe('$000,000.00')
    expect(editDollars('12E+5')).toBe('$200,000.00')
    expect(editDollars('5E-999999999')).toBe('$000,000.00')
    expect(editDollars('5E-2')).toBe('$000,000.05')
    expect(editDollars('abc')).toBe('$000,000.00')
  })
})
