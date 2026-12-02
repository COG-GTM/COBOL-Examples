import { useState } from 'react'
import ExamplePage from '../../components/ExamplePage.tsx'
import ScreenView from '../../cobol/ScreenView.tsx'
import {
  methodForRead,
  pressEnter,
  screenSizeScreen,
  startProgram,
  TOTAL_READS,
  type ScreenSizeState,
  type TerminalSize,
} from './logic.ts'

const LIMITS = { lines: { min: 12, max: 60 }, cols: { min: 40, max: 160 } }

function clamp(value: number, { min, max }: { min: number; max: number }) {
  return Number.isNaN(value) ? min : Math.min(max, Math.max(min, Math.trunc(value)))
}

export default function Page() {
  const [terminal, setTerminal] = useState<TerminalSize>({ lines: 24, cols: 80 })
  const [state, setState] = useState<ScreenSizeState | null>(() => startProgram(terminal))
  const [ended, setEnded] = useState(false)

  function resize(key: keyof TerminalSize, value: number) {
    setTerminal((size) => ({ ...size, [key]: clamp(value, LIMITS[key]) }))
  }

  function enter() {
    if (!state) return
    if (state.done) {
      setState(null)
      setEnded(true)
    } else {
      setState(pressEnter(state, terminal))
    }
  }

  function restart() {
    setEnded(false)
    setState(startProgram(terminal))
  }

  const read = state?.reads.length ?? 0

  return (
    <ExamplePage slug="screen_size">
      <div className="screen-controls">
        <label className="field">
          Terminal lines
          <input
            type="number"
            min={LIMITS.lines.min}
            max={LIMITS.lines.max}
            value={terminal.lines}
            onChange={(e) => resize('lines', e.target.valueAsNumber)}
          />
        </label>
        <label className="field">
          Terminal columns
          <input
            type="number"
            min={LIMITS.cols.min}
            max={LIMITS.cols.max}
            value={terminal.cols}
            onChange={(e) => resize('cols', e.target.valueAsNumber)}
          />
        </label>
        {state ? (
          <button type="button" onClick={enter}>
            {state.done ? 'Press a key to exit' : 'Press Enter'}
          </button>
        ) : (
          <button type="button" onClick={restart}>
            Run again
          </button>
        )}
      </div>
      <p className="screen-note" aria-live="polite">
        {state && !state.done
          ? `Read ${read} of ${TOTAL_READS}, using ${
              methodForRead(read) === 'accept'
                ? 'ACCEPT ... FROM LINES / COLUMNS'
                : 'CALL "CBL_GET_SCR_SIZE"'
            }. Change the terminal size, then press Enter: the program reads it again.`
          : state?.done
            ? 'The program displayed "Done." and the runtime is waiting for a key.'
            : ended
              ? 'The program has ended.'
              : null}
      </p>
      {state && (
        <ScreenView
          screen={screenSizeScreen(state, terminal)}
          label="Terminal"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || state.done) enter()
          }}
        />
      )}
    </ExamplePage>
  )
}
