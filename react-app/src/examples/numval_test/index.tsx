import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { run } from './logic.ts'

export default function NumvalPage() {
  const [first, setFirst] = useState('12.5')
  const [second, setSecond] = useState('3')
  return (
    <ExamplePage slug="numval_test">
      <label className="field">
        Enter first number (PIC X(10), converted with NUMVAL)
        <input value={first} onChange={(e) => setFirst(e.target.value)} />
      </label>
      <label className="field">
        Enter second number (PIC 9(10))
        <input value={second} onChange={(e) => setSecond(e.target.value)} />
      </label>
      <Console lines={run(first, second)} />
    </ExamplePage>
  )
}
