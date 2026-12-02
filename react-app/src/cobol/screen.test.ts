import { atPosition, blankScreen, cellAt, createScreen, display, screenText } from './screen.ts'

describe('atPosition', () => {
  it('splits 4- and 6-digit positions into line and column', () => {
    expect(atPosition('0505')).toEqual({ line: 5, column: 5 })
    expect(atPosition('012080')).toEqual({ line: 12, column: 80 })
  })
  it('rejects other lengths', () => {
    expect(() => atPosition('505')).toThrow()
  })
})

describe('display', () => {
  it('writes text at a 1-based line and column with colors', () => {
    const screen = createScreen(3, 10)
    display(screen, 'hi', { line: 2, column: 3, foregroundColor: 6, backgroundColor: 3 })
    expect(screenText(screen)).toEqual(['', '  hi', ''])
    expect(cellAt(screen, 2, 3)).toMatchObject({ ch: 'h', fg: 6, bg: 3 })
  })

  it('wraps past the last column and drops text past the last line', () => {
    const screen = createScreen(2, 4)
    expect(display(screen, 'abcdefghij', { line: 1, column: 3 })).toEqual({ line: 3, column: 5 })
    expect(screenText(screen)).toEqual(['  ab', 'cdef'])
  })

  it('clears the whole line first WITH BLANK LINE', () => {
    const screen = createScreen(1, 8)
    display(screen, '........', { line: 1, column: 1 })
    display(screen, 'ab', { line: 1, column: 3, blankLine: true })
    expect(screenText(screen)).toEqual(['  ab'])
  })

  it('clears after the text WITH ERASE EOL', () => {
    const screen = createScreen(1, 8)
    display(screen, '........', { line: 1, column: 1 })
    display(screen, 'ab', { line: 1, column: 3, eraseEol: true })
    expect(screenText(screen)).toEqual(['..ab'])
  })
})

describe('blankScreen', () => {
  it('clears every cell', () => {
    const screen = createScreen(2, 2)
    display(screen, 'abcd', { line: 1, column: 1 })
    blankScreen(screen)
    expect(screenText(screen)).toEqual(['', ''])
  })
})
