import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { PROMPTS, run } from './logic.ts'

export default function IsNumericPage() {
  const [values, setValues] = useState(['123', '45', ' 7 '])
  return (
    <ExamplePage slug="is_numeric">
      {PROMPTS.map((prompt, i) => (
        <label className="field" key={prompt}>
          {prompt.replace(/: $/, '')}
          <input
            value={values[i]}
            onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))}
          />
        </label>
      ))}
      <Console lines={run(values[0], values[1], values[2])} />
    </ExamplePage>
  )
}
