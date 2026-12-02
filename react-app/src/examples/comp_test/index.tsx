import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { run } from './logic.ts'

export default function CompTestPage() {
  const [input, setInput] = useState('5')
  return (
    <ExamplePage slug="comp_test">
      <label className="field">
        INPUT (PIC 999)
        <input value={input} onChange={(e) => setInput(e.target.value)} />
      </label>
      <Console lines={run(input)} />
    </ExamplePage>
  )
}
