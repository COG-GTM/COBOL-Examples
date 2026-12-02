import { run } from './logic.ts'

// Expected totals come from the program compiled with GnuCOBOL 3 and fed the same input.
const total = (first: string, second: string) => run(first, second)[2]

describe('numval_test', () => {
  it.each([
    ['12.5', '3', 'Total: 15.5'],
    ['  -4.25', '10', 'Total: 5.75'],
    ['5-', '0', 'Total: -5'],
    ['5CR', '0', 'Total: -5'],
    ['.5', '0', 'Total: 0.5'],
    ['+2', '0', 'Total: 2'],
    ['1.23456789', '0', 'Total: 1.23456789'],
    ['9999999999', '9999999999', 'Total: 19999999998'],
    ['-1.0000001', '1', 'Total: -1E-7'],
    ['0.000001', '0', 'Total: 1E-6'],
    ['.0078125', '9999999999', 'Total: 9999999999.007812'],
    ['12345678CR', '3', 'Total: 12345681'],
    ['1234567 DB', '3', 'Total: 1234570'],
    ['1-2', '3', 'Total: -9'],
    ['1.2-3', '0', 'Total: -1.23'],
  ])('NUMVAL(%j) + %j', (first, second, expected) => {
    expect(total(first, second)).toBe(expected)
  })

  it.each(['abc', '1,000', '1e3', '-', ' 1 2'])('treats %j as 0', (first) => {
    expect(total(first, '5')).toBe('Total: 5')
  })

  it('reads only the first ten characters of each field', () => {
    expect(total('12345678901', '1')).toBe('Total: 1234567891')
  })

  it('accepts only the leading digits of the PIC 9(10) value', () => {
    expect(total('1', '12a')).toBe('Total: 13')
    expect(total('1', '-3')).toBe('Total: 4')
    expect(total('1', '1.5')).toBe('Total: 2')
    expect(total('1', '1,2')).toBe('Total: 13')
    expect(total('1', '1a2')).toBe('Total: 1')
  })

  it('echoes the prompts with the typed values', () => {
    expect(run('7', '8').slice(0, 2)).toEqual(['Enter first number: 7', 'Enter second number: 8'])
  })
})
