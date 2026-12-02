import { useState } from 'react'
import inputTxt from '../../../../report_writer/input.txt?raw'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { run } from './logic.ts'
import './report_writer.css'

const SAMPLE_RECORDS = [
  ['004101', 'Ada Lovelace', 'MAT', 12],
  ['004102', 'Grace Hopper', 'CSC', 15],
  ['004103', 'Alan Turing', 'MAT', 9],
  ['004104', 'Emmy Noether', 'PHY', 11],
  ['004105', 'John von Neumann', 'PHY', 14],
] as const

/** 45 records: enough to spill the 37 detail lines of page 1 onto a second page. */
const TWO_PAGES = Array.from({ length: 45 }, (_, i) => {
  const [id, name, major, courses] = SAMPLE_RECORDS[i % SAMPLE_RECORDS.length]
  const studentId = String(Number(id) + 10 * Math.floor(i / SAMPLE_RECORDS.length))
  return `${studentId.padStart(6, '0')}${name.padEnd(20)}${major}${String(courses).padStart(2, '0')}\n`
}).join('')

export default function Page() {
  const [input, setInput] = useState(inputTxt)
  const { display, report } = run(input)

  return (
    <ExamplePage slug="report_writer">
      <label className="field report-input">
        input.txt — one record per line: student id 9(6), name X(20), major XXX, courses 99
        <textarea
          rows={8}
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </label>
      <div className="report-actions">
        <button type="button" onClick={() => setInput(inputTxt)}>
          Reset to input.txt
        </button>
        <button type="button" onClick={() => setInput(TWO_PAGES)}>
          Load 45 records (two pages)
        </button>
      </div>
      <Console lines={display} />
      <Console lines={report} label="report.txt" />
    </ExamplePage>
  )
}
