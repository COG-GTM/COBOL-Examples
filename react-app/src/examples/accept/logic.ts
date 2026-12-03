import { commandLine } from '../../cobol/commandLine.ts'
import { pic9, picX } from '../../cobol/fields.ts'
import { EXIT_MESSAGE, renderScreen, type ScreenWrite } from './screen.ts'

export interface ProgramOutput {
  /** Line-mode DISPLAY output, before the program switches to screen mode. */
  console: string[]
  /** The terminal in screen mode when the program ends. */
  screen: string[]
}

function withExitMessage(writes: ScreenWrite[]): string[] {
  const lastLine = Math.max(0, ...writes.map((w) => w.line))
  return renderScreen([...writes, { line: lastLine + 1, col: 1, text: EXIT_MESSAGE }])
}

export interface AcceptInputs {
  simple: string
  /** null when the user lets the 3 second TIMEOUT expire. */
  beforeTimeout: string | null
  autoSkip: string
  autoSkipAccepted: boolean
  /** null while the user is still typing (Enter not pressed yet). */
  noEcho: string | null
  upper: string
}

/** accept.cbl. Every ACCEPT targets ws-input PIC X(16). */
export function runAccept(inputs: AcceptInputs): ProgramOutput {
  const size = 16
  const field = (value: string) => picX(value, size)
  // A screen-mode field takes at most its own size; what is typed is echoed in place.
  const typed = (value: string) => value.slice(0, size)

  const console = [
    `Simple accept. Enter a value: ${inputs.simple}`,
    `You entered: ${field(inputs.simple)}`,
    'Press any key to enter screen mode.',
  ]

  // A TIMEOUT that expires leaves the field blank.
  const timed = typed(inputs.beforeTimeout ?? '')
  const upper = typed(inputs.upper).toUpperCase()
  const screen = withExitMessage([
    { line: 1, col: 1, text: 'Enter value or wait 3 seconds: ' },
    { line: 1, col: 32, text: timed },
    { line: 2, col: 1, text: 'You entered: ' },
    { line: 2, col: 14, text: field(timed) },
    { line: 3, col: 1, text: 'Enter 16 chars to auto skip: ' },
    { line: 3, col: 30, text: typed(inputs.autoSkip) },
    ...(inputs.autoSkipAccepted
      ? [
          { line: 4, col: 1, text: 'You entered: ' },
          { line: 4, col: 14, text: field(inputs.autoSkip) },
        ]
      : []),
    // NO-ECHO shows nothing while typing; the value is DISPLAYed only after Enter.
    { line: 5, col: 1, text: 'Enter a value (no echo): ' },
    ...(inputs.noEcho === null
      ? []
      : [
          { line: 6, col: 1, text: 'You entered: ' },
          { line: 6, col: 14, text: field(inputs.noEcho) },
        ]),
    { line: 7, col: 1, text: 'Enter a value: ' },
    { line: 7, col: 16, text: upper },
    { line: 8, col: 1, text: 'You entered: ' },
    { line: 8, col: 14, text: field(upper) },
  ])
  return { console, screen }
}

/**
 * accept-secure.cbl: ACCEPT ws-password PIC X(16) SECURE echoes asterisks; the program DISPLAYs
 * the value only once Enter is pressed.
 */
export function runAcceptSecure(password: string, entered = true): string[] {
  const typed = password.slice(0, 16)
  const prompt = [
    { line: 1, col: 1, text: 'Enter password: ' },
    { line: 1, col: 17, text: '*'.repeat(typed.length) },
  ]
  if (!entered) return renderScreen(prompt)
  return withExitMessage([
    ...prompt,
    { line: 2, col: 4, text: 'You entered: ' },
    { line: 2, col: 17, text: picX(typed, 16) },
  ])
}

export interface AcceptFromInputs {
  args: string[]
  /** Value of COB_TEST_ENV_KEY in the environment the program starts with ('' = not set). */
  envBefore: string
  now: Date
  userName: string
  consoleValue: string
  lines: number
  columns: number
}

const pad2 = (n: number) => String(n).padStart(2, '0')

function dayOfYear(date: Date): number {
  const startUtc = Date.UTC(date.getFullYear(), 0, 1)
  const dateUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return (dateUtc - startUtc) / 86_400_000 + 1
}

/** accept_from.cbl. Every ACCEPT ... FROM targets ws-input PIC X(50). */
export function runAcceptFrom(inputs: AcceptFromInputs): ProgramOutput {
  const field = (value: string) => picX(value, 50)
  const { now, args } = inputs
  const yyyy = String(now.getFullYear()).padStart(4, '0')
  const mm = pad2(now.getMonth() + 1)
  const dd = pad2(now.getDate())
  const ddd = String(dayOfYear(now)).padStart(3, '0')
  const time = pad2(now.getHours()) + pad2(now.getMinutes()) + pad2(now.getSeconds())
  const hundredths = pad2(Math.floor(now.getMilliseconds() / 10))
  // Monday is 1, Sunday is 7.
  const dayOfWeek = String(((now.getDay() + 6) % 7) + 1)

  const console = [
    ' ',
    'ACCEPT... FROM... Example Program',
    '---------------------------------',
    'Pass command line parameters to demo that feature',
    ' ',
    `accept from command-line: ${field(commandLine(args))}`,
    `accept from argument-number: ${field(pic9(args.length, 9))}`,
    ...args.map((arg) => `accept from argument-value: ${field(arg)}`),
    'Before environment setting set:',
    `accept from environment: ${field(inputs.envBefore)}`,
    // Reading an unset variable raises EC-IMP-ACCEPT (0x0601 = 1537).
    `accept from exception status: ${field(pic9(inputs.envBefore ? 0 : 1537, 9))}`,
    'After environment setting set:',
    `accept from environment: ${field('NOW SET!')}`,
    `accept from date: ${field(yyyy.slice(2) + mm + dd)}`,
    `accept from date yyyymmdd: ${field(yyyy + mm + dd)}`,
    `accept from day: ${field(yyyy.slice(2) + ddd)}`,
    `accept from day yyyyddd: ${field(yyyy + ddd)}`,
    `accept from time: ${field(time + hundredths)}`,
    `accept from day-of-week: ${field(dayOfWeek)}`,
    `accept from user name: ${field(inputs.userName)}`,
    `Enter value: ${inputs.consoleValue}`,
    `accept from console: ${field(inputs.consoleValue)}`,
    'Press enter to enter screen mode.',
  ]

  // CBL_GET_SCR_SIZE returns BINARY-CHAR UNSIGNED values, moved to PIC 9(3) for display.
  const lines = pic9(inputs.lines % 256, 3)
  const columns = pic9(inputs.columns % 256, 3)
  const screen = withExitMessage([
    { line: 2, col: 1, text: 'accept from lines: ' },
    { line: 2, col: 20, text: field(pic9(inputs.lines, 3)) },
    { line: 3, col: 1, text: 'accept from columns: ' },
    { line: 3, col: 22, text: field(pic9(inputs.columns, 3)) },
    { line: 4, col: 1, text: 'Using CBL_GET_SCR_SIZE instead: ' },
    { line: 5, col: 1, text: 'Num lines: ' },
    { line: 5, col: 14, text: lines },
    { line: 6, col: 1, text: 'Num cols: ' },
    { line: 6, col: 14, text: columns },
  ])
  return { console, screen }
}
