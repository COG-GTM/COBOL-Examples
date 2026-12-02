import { cellAt, screenText } from '../../cobol/screen.ts'
import { paintStep, startPaint, type PaintEvent, type PaintState } from './logic.ts'

function run(events: PaintEvent[], state: PaintState = startPaint()): PaintState {
  return events.reduce(paintStep, state)
}

const at = (line: number, column: number) => ({ line, column })

describe('mouse_example', () => {
  // Captured from the program compiled with cobc 3.1.2 in an 80x24 terminal.
  it('draws the status lines like GnuCOBOL', () => {
    const state = startPaint()
    expect(screenText(state.screen).slice(18, 21)).toEqual([
      'Current Draw color:',
      'Esc to exit. Number keys to change cursor draw color. Left mouse down to draw cu',
      'rrent color.',
    ])
    expect(cellAt(state.screen, 19, 21)).toMatchObject({ bg: 1 })
    expect(cellAt(state.screen, 20, 1)).toMatchObject({ fg: 7, bg: 1, highlight: true })
  })

  it('changes the draw color with number keys, capped at 7', () => {
    let state = run([{ type: 'key', key: '3' }])
    expect(state.color).toBe(3)
    expect(cellAt(state.screen, 19, 21)?.bg).toBe(3)
    state = run([{ type: 'key', key: '9' }], state)
    expect(state.color).toBe(7)
    state = run([{ type: 'key', key: '0' }], state)
    expect(cellAt(state.screen, 19, 21)?.bg).toBe(0)
    state = run([{ type: 'key', key: 'x' }], state)
    expect(state.color).toBe(0)
  })

  it('paints while the left button is held, and stops when it is released', () => {
    const state = run([
      { type: 'key', key: '4' },
      { type: 'mouse-move', position: at(2, 2) },
      { type: 'left-pressed', position: at(3, 3) },
      { type: 'mouse-move', position: at(3, 4) },
      { type: 'left-released', position: at(3, 5) },
      { type: 'mouse-move', position: at(3, 6) },
    ])
    expect(cellAt(state.screen, 2, 2)?.bg).toBe(0)
    expect(cellAt(state.screen, 3, 3)?.bg).toBe(4)
    expect(cellAt(state.screen, 3, 4)?.bg).toBe(4)
    expect(cellAt(state.screen, 3, 5)?.bg).toBe(0)
    expect(cellAt(state.screen, 3, 6)?.bg).toBe(0)
  })

  it('does not paint on the status lines', () => {
    const state = run([
      { type: 'left-pressed', position: at(19, 1) },
      { type: 'mouse-move', position: at(22, 5) },
    ])
    expect(cellAt(state.screen, 19, 1)).toMatchObject({ ch: 'C', bg: 0 })
    expect(cellAt(state.screen, 22, 5)?.bg).toBe(0)
  })

  it('repaints the cell under a held button when the color changes', () => {
    const state = run([
      { type: 'left-pressed', position: at(5, 5) },
      { type: 'key', key: '2' },
    ])
    expect(cellAt(state.screen, 5, 5)?.bg).toBe(2)
  })

  it('stops on Esc or on Q in either case', () => {
    expect(run([{ type: 'escape' }]).stopped).toBe(true)
    expect(run([{ type: 'key', key: 'q' }]).stopped).toBe(true)
    const stopped = run([{ type: 'key', key: 'Q' }, { type: 'key', key: '3' }])
    expect(stopped.color).toBe(1)
  })
})
