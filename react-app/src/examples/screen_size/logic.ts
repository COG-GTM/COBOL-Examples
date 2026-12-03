import { picZ } from '../../cobol/edited.ts'
import { createScreen, display, EXIT_WAIT_MESSAGE, type Screen } from '../../cobol/screen.ts'

export interface TerminalSize {
  lines: number
  cols: number
}

/** The program reads the size six times: three with ACCEPT FROM LINES/COLS, three with CBL_GET_SCR_SIZE. */
export const READS_PER_METHOD = 3
export const TOTAL_READS = READS_PER_METHOD * 2

const HEADER_ACCEPT =
  "Using 'ACCEPT ... FROM LINES' and 'ACCEPT ... FROM COLUMNS' to get screen size:"
const HEADER_CALL = "Using 'CBL_GET_SCR_SIZE' to get screen size:"

export type Method = 'accept' | 'call'

export function methodForRead(read: number): Method {
  return read <= READS_PER_METHOD ? 'accept' : 'call'
}

/**
 * The value a size field ends up holding. Both methods land in a BINARY-CHAR UNSIGNED or PIC ZZ9
 * field, so the value is shown through PIC ZZ9.
 */
function sizeDisplay(value: number): string {
  return picZ(value % 256, 3)
}

export interface ScreenSizeState {
  /** The sizes the program read so far, oldest first (1 to 6 entries while it runs). */
  reads: TerminalSize[]
  /** The program displayed "Done." and is waiting for the final key. */
  done: boolean
}

/** The terminal contents while the program runs in a terminal of `terminal` size. */
export function screenSizeScreen(state: ScreenSizeState, terminal: TerminalSize): Screen {
  const screen = createScreen(terminal.lines, terminal.cols)
  const read = state.reads.length
  const last = state.reads[read - 1]
  display(screen, methodForRead(read) === 'accept' ? HEADER_ACCEPT : HEADER_CALL, {
    line: 1,
    column: 1,
  })
  if (last) {
    display(screen, '-'.repeat(61), { line: 2, column: 1 })
    display(screen, 'Current screen size: ', { line: 3, column: 1 })
    display(screen, `Columns: ${sizeDisplay(last.cols)}`, { line: 4, column: 1 })
    display(screen, `  Lines: ${sizeDisplay(last.lines)}`, { line: 5, column: 1 })
    display(screen, 'Resize and press enter to continue', { line: 7, column: 1 })
  }
  if (state.done) {
    display(screen, 'Done.', { line: 9, column: 1 })
    display(screen, EXIT_WAIT_MESSAGE, { line: 10, column: 1 })
  }
  return screen
}

/** What pressing Enter does: read the size again, or finish after the sixth read. */
export function pressEnter(state: ScreenSizeState, terminal: TerminalSize): ScreenSizeState {
  if (state.done) return state
  if (state.reads.length >= TOTAL_READS) return { ...state, done: true }
  return { ...state, reads: [...state.reads, terminal] }
}

export function startProgram(terminal: TerminalSize): ScreenSizeState {
  return { reads: [terminal], done: false }
}
