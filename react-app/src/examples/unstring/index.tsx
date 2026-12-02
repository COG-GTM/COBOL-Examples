import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { DEFAULT_INPUTS, run, type UnstringInputs } from './logic.ts'

const FIELDS: { key: keyof UnstringInputs; label: string }[] = [
  { key: 'words', label: 'Examples 1-3: words split on spaces' },
  { key: 'singleDelimited', label: 'Example 4: split on < > ! | one field at a time' },
  { key: 'multiDelimited', label: 'Example 5: split on < > ! | into six fields' },
  { key: 'amount', label: 'Example 6: amount for PIC $999,999.99' },
]

export default function UnstringPage() {
  const [inputs, setInputs] = useState(DEFAULT_INPUTS)
  return (
    <ExamplePage slug="unstring">
      {FIELDS.map(({ key, label }) => (
        <label className="field" key={key}>
          {label}
          <input
            value={inputs[key]}
            maxLength={30}
            inputMode={key === 'amount' ? 'decimal' : undefined}
            onChange={(e) => setInputs({ ...inputs, [key]: e.target.value })}
          />
        </label>
      ))}
      <Console lines={run(inputs)} />
    </ExamplePage>
  )
}
