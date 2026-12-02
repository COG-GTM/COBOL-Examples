import { memo, useEffect, useRef, useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import '../../cobol/screen.css'
import {
  averageLines,
  computeDiff,
  MAX_COLS,
  MAX_TIMES_TO_RUN,
  REFRESHES_PER_RUN,
  redraw,
  SCREEN_LINES,
  timeOfDay,
  type Method,
} from './logic.ts'

type Phase = 'ready' | 'running' | 'waiting' | 'finished'

const METHOD_LABEL: Record<Method, string> = {
  at: 'DISPLAY "@" AT ws-screen-position',
  'line-column': 'DISPLAY "@" LINE ws-row-idx COLUMN ws-col-idx',
}

// The grid is written to directly, one DISPLAY at a time, like the real program; React renders
// it once and never touches the cells again.
const Grid = memo(function Grid({ gridRef }: { gridRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="cobol-screen" role="group" aria-label="Terminal" ref={gridRef}>
      {Array.from({ length: SCREEN_LINES }, (_, i) => (
        <div className="cobol-screen-row" key={i}>
          {Array.from({ length: MAX_COLS }, (_, j) => (
            <span key={j} className="fg-7 bg-0">
              {' '}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
})

const pause = () => new Promise((resolve) => setTimeout(resolve, 16))

export default function Page({ refreshes = REFRESHES_PER_RUN }: { refreshes?: number }) {
  const gridRef = useRef<HTMLDivElement>(null)
  const pressEnter = useRef<(() => void) | null>(null)
  const runId = useRef(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [status, setStatus] = useState('')
  const [results, setResults] = useState<string[]>([])

  function cells() {
    return Array.from(gridRef.current?.querySelectorAll('span') ?? [])
  }

  function writer() {
    const all = cells()
    return (line: number, column: number, text: string) => {
      for (let i = 0; i < text.length; i++) {
        const cell = all[(line - 1) * MAX_COLS + column - 1 + i]
        if (cell) cell.textContent = text[i]
      }
    }
  }

  function blankScreen() {
    for (const cell of cells()) cell.textContent = ' '
  }

  function waitForEnter(next: Phase = 'waiting') {
    setPhase(next)
    return new Promise<void>((resolve) => {
      pressEnter.current = resolve
    })
  }

  async function program(id: number) {
    const live = () => runId.current === id
    blankScreen()
    writer()(1, 1, 'Press enter to start...')
    await waitForEnter('ready')

    for (const method of ['at', 'line-column'] as Method[]) {
      if (!live()) return
      setPhase('running')
      blankScreen()
      const write = writer()
      const diffs: string[] = []
      for (let run = 1; run <= MAX_TIMES_TO_RUN; run++) {
        setStatus(`${METHOD_LABEL[method]}: run ${run} of ${MAX_TIMES_TO_RUN}`)
        const start = timeOfDay(new Date())
        redraw(write, method, refreshes)
        const end = timeOfDay(new Date())
        const diff = computeDiff(start, end)
        diffs.push(diff)
        write(25, 1, start)
        write(26, 1, end)
        write(27, 1, diff)
        await pause()
        if (!live()) return
      }

      blankScreen()
      diffs.forEach((diff, i) => write(i + 1, 1, diff))
      const [total, average, seconds] = averageLines(diffs)
      write(12, 1, total)
      write(13, 1, average)
      write(14, 1, seconds)
      setResults((lines) => [...lines, `${METHOD_LABEL[method]}: ${seconds} s average`])
      setStatus(`${METHOD_LABEL[method]}: average of ${MAX_TIMES_TO_RUN} runs on line 14`)
      await waitForEnter()
    }
    if (live()) setPhase('finished')
  }

  function start() {
    runId.current += 1
    setResults([])
    setStatus('')
    void program(runId.current)
  }

  // Start the program once on mount; unmounting abandons the run.
  useEffect(() => {
    const id = ++runId.current
    void program(id)
    return () => {
      runId.current += 1
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function enter() {
    const resolve = pressEnter.current
    pressEnter.current = null
    resolve?.()
  }

  return (
    <ExamplePage slug="display_timing">
      <div className="screen-controls">
        {phase === 'finished' ? (
          <button type="button" onClick={start}>
            Run again
          </button>
        ) : (
          <button type="button" onClick={enter} disabled={phase === 'running'}>
            Press Enter
          </button>
        )}
        <span className="screen-note" aria-live="polite">
          {phase === 'finished' ? 'The program has ended.' : status}
        </span>
      </div>
      <p className="screen-note">
        Each run redraws the 20×80 area {refreshes} times, one DISPLAY per cell, and reads the time
        before and after (ACCEPT FROM TIME, in hundredths). Lines 25–27 show the start, end and
        difference (0000SSss). After 10 runs the screen lists every difference, their sum (line
        12), the per-field average (line 13) and the average as SS.ss (line 14).
      </p>
      <Grid gridRef={gridRef} />
      <Console lines={results} label="Averages" />
    </ExamplePage>
  )
}
