// A virtual terminal that mimics GnuCOBOL screen mode: positioned DISPLAY, colors and line erasing.
// Lines and columns are 1-based, like LINE/COLUMN and AT in COBOL.

/** The eight COBOL screen colors (COB-COLOR-BLACK = 0 ... COB-COLOR-WHITE = 7). */
export const COLOR_NAMES = ['black', 'blue', 'green', 'cyan', 'red', 'magenta', 'yellow', 'white']

export const DEFAULT_FG = 7
export const DEFAULT_BG = 0

/** What the GnuCOBOL runtime prints when a screen-mode program ends (COB_EXIT_WAIT, on by default). */
export const EXIT_WAIT_MESSAGE = 'end of program, please press a key to exit'

export interface Cell {
  ch: string
  fg: number
  bg: number
  highlight: boolean
}

export interface Screen {
  lines: number
  cols: number
  cells: Cell[][]
}

export interface Position {
  line: number
  column: number
}

export interface DisplayOptions extends Position {
  /** WITH BLANK LINE: clear the whole line before writing. */
  blankLine?: boolean
  /** WITH ERASE EOL: clear from the end of the text to the end of the line. */
  eraseEol?: boolean
  foregroundColor?: number
  backgroundColor?: number
  highlight?: boolean
}

function blankCell(): Cell {
  return { ch: ' ', fg: DEFAULT_FG, bg: DEFAULT_BG, highlight: false }
}

function blankRow(cols: number): Cell[] {
  return Array.from({ length: cols }, blankCell)
}

export function createScreen(lines: number, cols: number): Screen {
  return { lines, cols, cells: Array.from({ length: lines }, () => blankRow(cols)) }
}

/** Copy of a screen that can be changed without touching the original. */
export function cloneScreen(screen: Screen): Screen {
  return { ...screen, cells: screen.cells.map((row) => row.map((cell) => ({ ...cell }))) }
}

/** DISPLAY ... WITH BLANK SCREEN. */
export function blankScreen(screen: Screen): void {
  screen.cells = Array.from({ length: screen.lines }, () => blankRow(screen.cols))
}

/** The AT operand: 'LLCC' (4 digits) or 'LLLCCC' (6 digits). */
export function atPosition(at: string): Position {
  const half = at.length / 2
  if (!/^\d+$/.test(at) || (at.length !== 4 && at.length !== 6)) {
    throw new Error(`AT position must be 4 or 6 digits, got "${at}"`)
  }
  return { line: Number(at.slice(0, half)), column: Number(at.slice(half)) }
}

function clearCells(screen: Screen, line: number, fromColumn: number): void {
  const row = screen.cells[line - 1]
  if (!row) return
  for (let col = Math.max(fromColumn, 1); col <= screen.cols; col++) row[col - 1] = blankCell()
}

/**
 * Positioned DISPLAY. Text that runs past the last column wraps onto the next line, as curses does;
 * text past the last line is dropped. Returns the position just after the text.
 */
export function display(screen: Screen, text: string, options: DisplayOptions): Position {
  let { line, column } = options
  if (options.blankLine) clearCells(screen, line, 1)
  for (const ch of text) {
    if (column > screen.cols) {
      line += 1
      column = 1
    }
    const row = screen.cells[line - 1]
    if (row) {
      row[column - 1] = {
        ch,
        fg: options.foregroundColor ?? DEFAULT_FG,
        bg: options.backgroundColor ?? DEFAULT_BG,
        highlight: options.highlight ?? false,
      }
    }
    column += 1
  }
  if (options.eraseEol) clearCells(screen, line, column)
  return { line, column }
}

/** The screen as plain text, one string per line with trailing spaces removed. */
export function screenText(screen: Screen): string[] {
  return screen.cells.map((row) =>
    row
      .map((cell) => cell.ch)
      .join('')
      .trimEnd(),
  )
}

export function cellAt(screen: Screen, line: number, column: number): Cell | undefined {
  return screen.cells[line - 1]?.[column - 1]
}
