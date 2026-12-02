import { editZZ9, run } from './logic.ts'

// Expected values come from the program compiled with GnuCOBOL 3 and fed the same input.
describe('comp_test', () => {
  it('prints the COMP, DISPLAY and edited values, then the accepted input', () => {
    expect(run('5')).toEqual(['COMP: 024', 'DISP:024', 'DYNA: 24', 'INPUT: 5', 'INPUT: 005', 'COMP: 005'])
  })

  it.each([
    ['123', '123'],
    ['1234', '123'],
    ['99999', '999'],
    ['12a', '012'],
    [' 12', '012'],
    ['-5', '005'],
    ['1.5', '001'],
    ['abc', '000'],
    ['', '000'],
  ])('ACCEPT %j into PIC 999 gives %s', (input, expected) => {
    expect(run(input).slice(4)).toEqual([`INPUT: ${expected}`, `COMP: ${expected}`])
  })

  it('suppresses leading zeros in PIC ZZ9', () => {
    expect([editZZ9(0), editZZ9(7), editZZ9(240)]).toEqual(['  0', '  7', '240'])
  })
})
