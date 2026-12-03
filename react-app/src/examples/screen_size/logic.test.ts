import { screenText } from '../../cobol/screen.ts'
import { pressEnter, screenSizeScreen, startProgram, type ScreenSizeState } from './logic.ts'

const small = { lines: 24, cols: 80 }
const large = { lines: 33, cols: 100 }

function run(presses: { lines: number; cols: number }[]): ScreenSizeState {
  return presses.reduce((state, size) => pressEnter(state, size), startProgram(small))
}

describe('get_screen_size', () => {
  // Captured from the program compiled with cobc 3.1.2 in tmux, resized from 80x24 to 100x33
  // after the third read.
  it('shows the ACCEPT FROM LINES/COLUMNS reading first', () => {
    expect(screenText(screenSizeScreen(startProgram(small), small)).slice(0, 8)).toEqual([
      "Using 'ACCEPT ... FROM LINES' and 'ACCEPT ... FROM COLUMNS' to get screen size:",
      '-------------------------------------------------------------',
      'Current screen size:',
      'Columns:  80',
      '  Lines:  24',
      '',
      'Resize and press enter to continue',
      '',
    ])
  })

  it('switches to CBL_GET_SCR_SIZE for the fourth read and picks up the new size', () => {
    const state = run([small, large])
    expect(state.reads).toHaveLength(3)
    const next = pressEnter(state, large)
    expect(screenText(screenSizeScreen(next, large)).slice(0, 7)).toEqual([
      "Using 'CBL_GET_SCR_SIZE' to get screen size:",
      '-------------------------------------------------------------',
      'Current screen size:',
      'Columns: 100',
      '  Lines:  33',
      '',
      'Resize and press enter to continue',
    ])
  })

  it('keeps the old reading until Enter is pressed', () => {
    const lines = screenText(screenSizeScreen(startProgram(small), large))
    expect(lines[3]).toBe('Columns:  80')
    expect(lines).toHaveLength(33)
  })

  it('prints Done. after the sixth Enter, then the runtime exit prompt', () => {
    const state = run([small, small, large, large, large, large])
    expect(state.done).toBe(true)
    expect(screenText(screenSizeScreen(state, large)).slice(6, 10)).toEqual([
      'Resize and press enter to continue',
      '',
      'Done.',
      'end of program, please press a key to exit',
    ])
  })
})
