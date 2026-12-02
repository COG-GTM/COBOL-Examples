import { commandLine, splitArgs } from './commandLine.ts'

describe('splitArgs', () => {
  it('splits on whitespace and groups quoted text', () => {
    expect(splitArgs('"this is one cmd arg" these are individual')).toEqual([
      'this is one cmd arg',
      'these',
      'are',
      'individual',
    ])
  })

  it('handles single quotes, escapes, empty quoted args and extra spaces', () => {
    expect(splitArgs(`  a\\ b  'c d' "" e"f"  `)).toEqual(['a b', 'c d', '', 'ef'])
  })

  it('keeps a backslash inside double quotes unless it escapes " \\ $ or `', () => {
    expect(splitArgs(String.raw`"a\b" "c\"d" "e\\f"`)).toEqual([
      String.raw`a\b`,
      'c"d',
      String.raw`e\f`,
    ])
  })

  it('returns no arguments for blank input', () => {
    expect(splitArgs('   ')).toEqual([])
  })
})

describe('commandLine', () => {
  it('joins the arguments with single spaces', () => {
    expect(commandLine(['this is one cmd arg', 'these'])).toBe('this is one cmd arg these')
  })
  it('splits only on space, tab and newline, as the default IFS does', () => {
    expect(splitArgs('a\u00a0b c\td')).toEqual(['a\u00a0b', 'c', 'd'])
  })
})
