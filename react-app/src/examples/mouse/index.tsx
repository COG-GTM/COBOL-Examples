import { useEffect, useRef, useState, type PointerEvent } from 'react'
import ExamplePage from '../../components/ExamplePage.tsx'
import { cellFromEvent } from '../../cobol/cellFromEvent.ts'
import ScreenView from '../../cobol/ScreenView.tsx'
import { COLOR_NAMES } from '../../cobol/screen.ts'
import { paintStep, startPaint, type PaintEvent } from './logic.ts'

export default function Page() {
  const [state, setState] = useState(startPaint)
  const terminal = useRef<HTMLDivElement>(null)
  const send = (event: PaintEvent) => setState((current) => paintStep(current, event))

  // The button can be released outside the terminal; the program still sees LEFT-RELEASED.
  useEffect(() => {
    const release = () =>
      setState((current) =>
        current.clicked && current.cursor
          ? paintStep(current, { type: 'left-released', position: current.cursor })
          : current,
      )
    window.addEventListener('pointerup', release)
    return () => window.removeEventListener('pointerup', release)
  }, [])

  function onPointer(type: 'left-pressed' | 'left-released' | 'mouse-move') {
    return (event: PointerEvent<HTMLDivElement>) => {
      if (type !== 'mouse-move' && event.button !== 0) return
      const position = cellFromEvent(event)
      if (!position) return
      if (type === 'left-pressed') {
        event.preventDefault()
        terminal.current?.focus()
      }
      send({ type, position })
    }
  }

  function restart() {
    setState(startPaint())
    requestAnimationFrame(() => terminal.current?.focus())
  }

  return (
    <ExamplePage slug="mouse">
      {state.stopped ? (
        <div className="screen-controls">
          <p className="notice">The program ended with STOP RUN.</p>
          <button type="button" onClick={restart}>
            Run again
          </button>
        </div>
      ) : (
        <>
          <p className="screen-note">
            Click the terminal, then hold the left mouse button to draw. Keys 0–7 pick a color (8
            and 9 become 7, 0 is black and erases); Esc or Q ends the program. Current color:{' '}
            <strong>{COLOR_NAMES[state.color]}</strong>.
          </p>
          <ScreenView
            ref={terminal}
            screen={state.screen}
            label="Terminal"
            tabIndex={0}
            style={{ cursor: 'crosshair', userSelect: 'none', touchAction: 'none' }}
            onPointerDown={onPointer('left-pressed')}
            onPointerUp={onPointer('left-released')}
            onPointerMove={onPointer('mouse-move')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') send({ type: 'escape' })
              else if (event.key.length === 1) send({ type: 'key', key: event.key })
            }}
          />
        </>
      )}
    </ExamplePage>
  )
}
