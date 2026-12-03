import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { splitArgs } from '../../cobol/commandLine.ts'
import { runReadCmdLineArgs, runReadSpecificCmdLineArgs } from './logic.ts'

export default function Page() {
  const [typed, setTyped] = useState('foo --TEST "a b"')
  const args = splitArgs(typed)

  return (
    <ExamplePage slug="read_command_args">
      <label className="field">
        Command-line arguments (as typed after the program name)
        <input value={typed} onChange={(e) => setTyped(e.target.value)} />
      </label>
      <p>
        {args.length} argument{args.length === 1 ? '' : 's'}:{' '}
        {args.map((arg, i) => (
          <code key={i} style={{ whiteSpace: 'pre', marginRight: '0.5rem' }}>
            [{arg}]
          </code>
        ))}
      </p>
      <Console label="read_cmd_line_args output" lines={runReadCmdLineArgs(args)} />
      <Console
        label="read_specific_cmd_line_args output"
        lines={runReadSpecificCmdLineArgs(args)}
      />
    </ExamplePage>
  )
}
