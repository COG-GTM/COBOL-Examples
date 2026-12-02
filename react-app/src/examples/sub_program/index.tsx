import { useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { picX } from '../../cobol/fields.ts'
import {
  INITIAL_STORAGE,
  callSubApp,
  displayMessage,
  runMainApp,
  type SubAppStorage,
} from './logic.ts'

interface Session {
  items: [string, string]
  storage: SubAppStorage
  lines: string[]
}

function startSession(input1: string, input2: string): Session {
  const items: [string, string] = [picX(input1, 10), picX(input2, 10)]
  return { items, storage: INITIAL_STORAGE, lines: displayMessage(...items) }
}

export default function Page() {
  const [input1, setInput1] = useState('hello')
  const [input2, setInput2] = useState('world')
  const [session, setSession] = useState(() => startSession('hello', 'world'))

  function edit(value1: string, value2: string) {
    setInput1(value1)
    setInput2(value2)
    setSession(startSession(value1, value2))
  }

  function call(byReference: boolean) {
    setSession((s) => {
      const result = callSubApp(s.storage, ...s.items)
      const items = byReference ? result.linkage : s.items
      const heading = `Calling sub program by ${byReference ? 'reference' : 'content'}:`
      return {
        items,
        storage: result.storage,
        lines: [...s.lines, heading, ...result.lines, ...displayMessage(...items)],
      }
    })
  }

  function cancel() {
    setSession((s) => ({
      ...s,
      storage: INITIAL_STORAGE,
      lines: [...s.lines, 'Cancelling sub program'],
    }))
  }

  return (
    <ExamplePage slug="sub_program">
      <label className="field">
        Enter value for #1
        <input value={input1} onChange={(e) => edit(e.target.value, input2)} />
      </label>
      <label className="field">
        Enter value for #2
        <input value={input2} onChange={(e) => edit(input1, e.target.value)} />
      </label>
      <Console label="main_app output" lines={runMainApp(input1, input2)} />

      <h3>Make the calls yourself</h3>
      <p>
        Editing the values above starts over; CALL and CANCEL sub-app in any order to see which
        storage survives.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" onClick={() => call(false)}>
          CALL BY CONTENT
        </button>
        <button type="button" onClick={() => call(true)}>
          CALL BY REFERENCE
        </button>
        <button type="button" onClick={cancel}>
          CANCEL
        </button>
        <button type="button" onClick={() => setSession(startSession(input1, input2))}>
          Restart
        </button>
      </div>
      <table aria-label="Storage" style={{ marginTop: '0.75rem', borderSpacing: '1rem 0.25rem' }}>
        <tbody>
          <tr>
            <th scope="row" style={{ textAlign: 'left' }}>
              main-app ws-item-1 / ws-item-2
            </th>
            <td>
              <code style={{ whiteSpace: 'pre' }}>{session.items[0]}</code>{' '}
              <code style={{ whiteSpace: 'pre' }}>{session.items[1]}</code>
            </td>
          </tr>
          <tr>
            <th scope="row" style={{ textAlign: 'left' }}>
              sub-app ws-test-item-1 / ws-test-item-2
            </th>
            <td>
              <code style={{ whiteSpace: 'pre' }}>{session.storage.ws1}</code>{' '}
              <code style={{ whiteSpace: 'pre' }}>{session.storage.ws2}</code>
            </td>
          </tr>
        </tbody>
      </table>
      <Console label="Call log" lines={session.lines} />
    </ExamplePage>
  )
}
