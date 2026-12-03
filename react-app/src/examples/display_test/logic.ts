import {
  atPosition,
  createScreen,
  display,
  EXIT_WAIT_MESSAGE,
  type DisplayOptions,
  type Screen,
} from '../../cobol/screen.ts'

export const SCREEN_LINES = 24
export const SCREEN_COLUMNS = 80

export interface Statement {
  /** The DISPLAY statement as written in display-test.cbl. */
  source: string
  options: DisplayOptions
  bell?: boolean
}

const TEXT = 'hello world'

export const STATEMENTS: Statement[] = [
  { source: 'display "hello world" at 0505', options: atPosition('0505') },
  { source: 'display "hello world" line 06 column 05', options: { line: 6, column: 5 } },
  {
    source: 'display "hello world" line 07 column 05 with blank line',
    options: { line: 7, column: 5, blankLine: true },
  },
  {
    source: 'display "hello world" line 08 column 05 with erase eol',
    options: { line: 8, column: 5, eraseEol: true },
  },
  {
    source: 'display "hello world" line 09 column 05 with bell',
    options: { line: 9, column: 5 },
    bell: true,
  },
  {
    source: 'display "hello world" background-color 03 foreground-color 06 at 1005',
    options: { ...atPosition('1005'), backgroundColor: 3, foregroundColor: 6 },
  },
]

export interface DisplayTestRun {
  /** How many DISPLAY statements to execute; the program ends once all of them have run. */
  executed: number
  /** Character to fill the screen with first, to show what BLANK LINE and ERASE EOL clear. */
  fill?: string
}

export function runDisplayTest({ executed, fill }: DisplayTestRun): Screen {
  const screen = createScreen(SCREEN_LINES, SCREEN_COLUMNS)
  if (fill) {
    for (let line = 1; line <= SCREEN_LINES; line++) {
      display(screen, fill.repeat(SCREEN_COLUMNS), { line, column: 1 })
    }
  }
  const count = Math.min(executed, STATEMENTS.length)
  for (const statement of STATEMENTS.slice(0, count)) display(screen, TEXT, statement.options)
  // GOBACK: the runtime waits for a key below the last DISPLAY before leaving screen mode.
  if (count === STATEMENTS.length) display(screen, EXIT_WAIT_MESSAGE, { line: 11, column: 1 })
  return screen
}
