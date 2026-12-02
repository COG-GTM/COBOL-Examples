import { cellAt, screenText } from '../../cobol/screen.ts'
import { runDisplayTest, STATEMENTS } from './logic.ts'

describe('display-test', () => {
  // Captured from the program compiled with cobc 3.1.2 in an 80x24 terminal.
  it('matches the GnuCOBOL screen after the program runs', () => {
    const screen = runDisplayTest({ executed: STATEMENTS.length })
    expect(screenText(screen).slice(0, 12)).toEqual([
      '',
      '',
      '',
      '',
      '    hello world',
      '    hello world',
      '    hello world',
      '    hello world',
      '    hello world',
      '    hello world',
      'end of program, please press a key to exit',
      '',
    ])
  })

  it('draws the last line in yellow on cyan', () => {
    const screen = runDisplayTest({ executed: STATEMENTS.length })
    expect(cellAt(screen, 10, 5)).toMatchObject({ ch: 'h', fg: 6, bg: 3 })
    expect(cellAt(screen, 9, 5)).toMatchObject({ fg: 7, bg: 0 })
  })

  it('executes the statements one at a time', () => {
    const lines = screenText(runDisplayTest({ executed: 2 }))
    expect(lines[5]).toBe('    hello world')
    expect(lines[6]).toBe('')
    expect(lines[10]).toBe('')
  })

  it('shows what BLANK LINE and ERASE EOL clear on a filled screen', () => {
    const lines = screenText(runDisplayTest({ executed: STATEMENTS.length, fill: '.' }))
    const dots = '.'.repeat(80)
    expect(lines[5]).toBe(`....hello world${dots.slice(15)}`)
    expect(lines[6]).toBe('    hello world')
    expect(lines[7]).toBe('....hello world')
    expect(lines[8]).toBe(`....hello world${dots.slice(15)}`)
  })
})
