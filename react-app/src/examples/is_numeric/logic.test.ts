import { run } from './logic.ts'

// Expected verdicts come from the program compiled with GnuCOBOL 3 and fed the same input.
const verdicts = (a: string, b: string, c: string) => run(a, b, c).filter((_, i) => i % 2 === 1)

describe('is_numeric', () => {
  it('fails a short plain value because of its trailing spaces', () => {
    expect(verdicts('123', '45', ' 7 ')).toEqual([
      '123        is not numeric.',
      '0000000045 is numeric!',
      '7 is numeric!',
    ])
  })

  it('rejects embedded letters, spaces and signs', () => {
    expect(verdicts('12a', '4 5', 'a')).toEqual([
      '12a        is not numeric.',
      '00000004 5 is not numeric.',
      'a is not numeric.',
    ])
    expect(verdicts('x', '-5', 'x')[1]).toBe('00000000-5 is not numeric.')
  })

  it('accepts a full ten-digit value and keeps the rightmost ten when justified', () => {
    expect(verdicts('1234567890', '12345678901', '00')).toEqual([
      '1234567890 is numeric!',
      '2345678901 is numeric!',
      '00 is numeric!',
    ])
  })

  it('keeps trailing spaces typed into the justified field', () => {
    expect(verdicts('x', '45   ', 'x')[1]).toBe('0000045    is not numeric.')
  })

  it('treats a blank trimmed value as numeric', () => {
    expect(verdicts('x', '45  ', '')[2]).toBe(' is numeric!')
  })

  it('echoes each prompt with the typed value', () => {
    expect(run('1', '2', '3')[2]).toBe('(right justify, zero fill) Enter another value: 2')
  })
})
