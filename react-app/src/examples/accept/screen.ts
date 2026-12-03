/** One DISPLAY/ACCEPT ... AT LLCC in GnuCOBOL screen mode: 1-based line and column. */
export interface ScreenWrite {
  line: number
  col: number
  text: string
}

/** What the terminal shows after the given positioned writes, one string per screen line. */
export function renderScreen(writes: ScreenWrite[]): string[] {
  const rows: string[][] = []
  for (const { line, col, text } of writes) {
    const row = (rows[line - 1] ??= [])
    for (let i = 0; i < text.length; i++) row[col - 1 + i] = text[i]
  }
  return Array.from(rows, (row) =>
    Array.from(row ?? [], (ch) => ch ?? ' ')
      .join('')
      .trimEnd(),
  )
}

/** GnuCOBOL prints this on the last used line when a screen-mode program ends. */
export const EXIT_MESSAGE = 'end of program, please press a key to exit'
