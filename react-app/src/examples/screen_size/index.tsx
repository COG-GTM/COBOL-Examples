import { useState } from 'react'
import ExamplePage from '../../components/ExamplePage.tsx'
import { isExitKey } from '../../cobol/keys.ts'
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
  const [drafts, setDrafts] = useState({ lines: '24', cols: '80' })

  // Apply a size as soon as it is in range, but only clamp when the field loses focus, so
  // typing 33 doesn't get clamped to 12 after the first digit.
  function edit(key: keyof TerminalSize, text: string) {
    setDrafts((d) => ({ ...d, [key]: text }))
    const value = Number(text)
    const { min, max } = LIMITS[key]
    if (text !== '' && Number.isInteger(value) && value >= min && value <= max) {
      setTerminal((size) => ({ ...size, [key]: value }))
    }
  }

  function commit(key: keyof TerminalSize): TerminalSize {
    const value = clamp(Number(drafts[key] || NaN), LIMITS[key])
    setDrafts((d) => ({ ...d, [key]: String(value) }))
    setTerminal((size) => ({ ...size, [key]: value }))
    return { ...terminal, [key]: value }
  }

  function enter(size = terminal) {
    if (!state) return
    if (state.done) {
      setState(null)
      setEnded(true)
    } else {
      setState(pressEnter(state, size))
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
            value={drafts.lines}
            onChange={(e) => edit('lines', e.target.value)}
            onBlur={() => commit('lines')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isExitKey(e)) enter(commit('lines'))
            }}
          />
        </label>
        <label className="field">
          Terminal columns
          <input
            type="number"
            min={LIMITS.cols.min}
            max={LIMITS.cols.max}
            value={drafts.cols}
            onChange={(e) => edit('cols', e.target.value)}
            onBlur={() => commit('cols')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isExitKey(e)) enter(commit('cols'))
            }}
          />
        </label>
        {state ? (
          <button type="button" onClick={() => enter()}>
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
            if (isExitKey(e) && (e.key === 'Enter' || state.done)) enter()
          }}
        />
      )}
    </ExamplePage>
  )
}
