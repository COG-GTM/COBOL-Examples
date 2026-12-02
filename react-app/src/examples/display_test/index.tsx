import { useState } from 'react'
import ExamplePage from '../../components/ExamplePage.tsx'
import { beep } from '../../cobol/beep.ts'
import { isExitKey } from '../../cobol/keys.ts'
import ScreenView from '../../cobol/ScreenView.tsx'
import { runDisplayTest, STATEMENTS } from './logic.ts'

export default function Page() {
  const [executed, setExecuted] = useState(0)
  const [fill, setFill] = useState(false)
  const [bells, setBells] = useState(0)
  const [ended, setEnded] = useState(false)
  const finished = executed >= STATEMENTS.length

  function runUpTo(count: number) {
    const rang = STATEMENTS.slice(executed, count).some((statement) => statement.bell)
    if (rang) {
      beep()
      setBells((n) => n + 1)
    }
    setExecuted(count)
  }

  return (
    <ExamplePage slug="display_test">
      <div className="screen-controls">
        <button type="button" onClick={() => runUpTo(executed + 1)} disabled={finished}>
          Step
        </button>
        <button type="button" onClick={() => runUpTo(STATEMENTS.length)} disabled={finished}>
          Run to end
        </button>
        {finished && !ended && (
          <button type="button" onClick={() => setEnded(true)}>
            Press a key to exit
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setExecuted(0)
            setEnded(false)
            setBells(0)
          }}
        >
          Reset
        </button>
        <label className="checkbox">
          <input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} />
          Fill the screen with dots first
        </label>
      </div>
      <ol className="statement-list">
        {STATEMENTS.map((statement, i) => (
          <li key={i} className={i < executed ? 'done' : i === executed ? 'next' : undefined}>
            {statement.source}
          </li>
        ))}
      </ol>
      {ended ? (
        <p className="notice">The program has ended.</p>
      ) : (
        <ScreenView
          key={bells}
          className={bells > 0 ? 'bell' : undefined}
          screen={runDisplayTest({ executed, fill: fill ? '.' : undefined })}
          label="Terminal"
          tabIndex={finished ? 0 : undefined}
          onKeyDown={finished ? (e) => isExitKey(e) && setEnded(true) : undefined}
        />
      )}
      <p className="screen-note">
        The terminal is 80×24. WITH BELL sounds a short beep and flashes the border. Turn on the dot
        fill to see that WITH BLANK LINE clears the whole line first, and WITH ERASE EOL clears
        everything after the text.
      </p>
    </ExamplePage>
  )
}
