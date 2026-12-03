import { cloneScreen, createScreen, display, type Position, type Screen } from '../../cobol/screen.ts'

export const SCREEN_LINES = 24
export const SCREEN_COLUMNS = 80
/** Drawing is only allowed above the status lines: ws-cursor-line < 19. */
export const LAST_DRAW_LINE = 18
export const MAX_COLOR = 7

const HELP =
  'Esc to exit. Number keys to change cursor draw color. Left mouse down to draw current color.'

export type PaintEvent =
  | { type: 'key'; key: string }
  | { type: 'escape' }
  | { type: 'left-pressed'; position: Position }
  | { type: 'left-released'; position: Position }
  | { type: 'mouse-move'; position: Position }

export interface PaintState {
  screen: Screen
  /** ws-draw-color, 0-7. */
  color: number
  /** ws-mouse-clicked: the left button is held down. */
  clicked: boolean
  /** ws-cursor-position: where the last mouse event happened. */
  cursor: Position | null
  /** The program ended with STOP RUN (Esc or Q). */
  stopped: boolean
}

function drawColorSwatch(screen: Screen, color: number) {
  display(screen, ' ', { line: 19, column: 21, backgroundColor: color })
}

export function startPaint(): PaintState {
  const screen = createScreen(SCREEN_LINES, SCREEN_COLUMNS)
  display(screen, 'Current Draw color:', { line: 19, column: 1 })
  display(screen, HELP, {
    line: 20,
    column: 1,
    foregroundColor: 7,
    highlight: true,
    backgroundColor: 1,
  })
  drawColorSwatch(screen, 1)
  return { screen, color: 1, clicked: false, cursor: null, stopped: false }
}

/** One pass of the PERFORM UNTIL ws-exit loop, driven by the key or mouse event that ended the ACCEPT. */
export function paintStep(state: PaintState, event: PaintEvent): PaintState {
  if (state.stopped) return state
  let { color, clicked, cursor } = state

  if (event.type === 'key') {
    const key = event.key.toUpperCase() // ACCEPT ... UPPER
    if (key === 'Q') return { ...state, stopped: true }
    if (/^\d$/.test(key)) color = Math.min(Number(key), MAX_COLOR)
  } else if (event.type === 'escape') {
    return { ...state, stopped: true }
  } else {
    cursor = event.position
    if (event.type === 'left-pressed') clicked = true
    if (event.type === 'left-released') clicked = false
  }

  const canDraw =
    clicked && cursor !== null && cursor.line <= LAST_DRAW_LINE && cursor.column <= SCREEN_COLUMNS
  if (color === state.color && !canDraw && cursor === state.cursor && clicked === state.clicked) {
    return state
  }

  const screen = cloneScreen(state.screen)
  // The loop redraws the swatch at the top of the next pass.
  drawColorSwatch(screen, color)
  if (canDraw && cursor) display(screen, ' ', { ...cursor, backgroundColor: color })
  return { screen, color, clicked, cursor, stopped: false }
}
