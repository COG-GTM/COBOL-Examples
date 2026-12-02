import { pic9 } from '../../cobol/fields.ts'
import { atPosition } from '../../cobol/screen.ts'

export const MAX_ROWS = 20
export const MAX_COLS = 80
export const MAX_TIMES_TO_RUN = 10
export const REFRESHES_PER_RUN = 100
/** The program writes run times on lines 25-27, so it needs at least a 27-line terminal. */
export const SCREEN_LINES = 27

export type Method = 'at' | 'line-column'

/** ACCEPT ... FROM TIME: HHMMSSss, hundredths of a second. */
export function timeOfDay(date: Date): string {
  return (
    pic9(date.getHours(), 2) +
    pic9(date.getMinutes(), 2) +
    pic9(date.getSeconds(), 2) +
    pic9(Math.floor(date.getMilliseconds() / 10), 2)
  )
}

/**
 * The compute-and-display-diff paragraph. Only seconds and hundredths are compared, and the
 * PIC 999 work fields are unsigned, so borrowing from second 00 stores 1 instead of -1. The
 * hour and minute of a ws-time-diff entry are never set and stay 00.
 */
export function computeDiff(start: string, end: string): string {
  let endSec = Number(end.slice(4, 6))
  let endMilli = Number(end.slice(6, 8))
  const startSec = Number(start.slice(4, 6))
  const startMilli = Number(start.slice(6, 8))

  if (startMilli > endMilli) {
    endMilli += 100
    endSec = Math.abs(endSec - 1)
  }
  const diffMilli = endMilli - startMilli
  if (startSec > endSec) endSec += 60
  const diffSec = endSec - startSec
  return '0000' + pic9(diffSec, 2) + pic9(diffMilli, 2)
}

/**
 * The compute-and-display-average paragraph: the lines it DISPLAYs at 1201, 1301 and 1401.
 * Seconds and hundredths are averaged separately with truncation, without carrying.
 */
export function averageLines(diffs: string[]): [string, string, string] {
  let sec = 0
  let milli = 0
  for (const diff of diffs) {
    sec = (sec + Number(diff.slice(4, 6))) % 1000
    milli = (milli + Number(diff.slice(6, 8))) % 1000
  }
  const total = '000000' + pic9(sec, 3) + pic9(milli, 3)
  const avgSec = Math.trunc(sec / MAX_TIMES_TO_RUN)
  const avgMilli = Math.trunc(milli / MAX_TIMES_TO_RUN)
  const average = '000000' + pic9(avgSec, 3) + pic9(avgMilli, 3)
  return [total, average, `${pic9(avgSec, 2)}.${pic9(avgMilli, 2)}`]
}

/**
 * One timed run: `refreshes` full redraws of the 20x80 area with "@", one DISPLAY per cell.
 * AT builds the 4-digit ws-screen-position and parses it; LINE/COLUMN passes the two numbers.
 */
export function redraw(
  write: (line: number, column: number, text: string) => void,
  method: Method,
  refreshes = REFRESHES_PER_RUN,
): void {
  for (let refresh = 1; refresh <= refreshes; refresh++) {
    for (let row = 1; row <= MAX_ROWS; row++) {
      for (let col = 1; col <= MAX_COLS; col++) {
        if (method === 'at') {
          const { line, column } = atPosition(pic9(row, 2) + pic9(col, 2))
          write(line, column, '@')
        } else {
          write(row, col, '@')
        }
      }
    }
  }
}
