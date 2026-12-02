import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { DEFAULT_VALUE, run } from './logic.ts'

export default function TrimPage() {
  const [value, setValue] = useState(DEFAULT_VALUE)
  return (
    <ExamplePage slug="trim">
      <label className="field">
        ws-test-string-1 (PIC X(30)), spaces are kept
        <input value={value} maxLength={30} onChange={(e) => setValue(e.target.value)} />
      </label>
      <Console lines={run(value)} />
    </ExamplePage>
  )
}
