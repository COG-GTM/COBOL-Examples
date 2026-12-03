import { useRef, useState } from 'react'
import Console from '../../components/Console.tsx'
import ExamplePage from '../../components/ExamplePage.tsx'
import { splitArgs } from '../../cobol/commandLine.ts'
import { runAccept, runAcceptFrom, runAcceptSecure } from './logic.ts'

const row = { display: 'flex', flexWrap: 'wrap', gap: '0 1rem' } as const

function AcceptExample() {
  const [simple, setSimple] = useState('test')
  const [timedOut, setTimedOut] = useState(false)
  const [beforeTimeout, setBeforeTimeout] = useState('typed')
  const [autoSkip, setAutoSkip] = useState('1234567890123456')
  const [autoSkipAccepted, setAutoSkipAccepted] = useState(true)
  const [noEcho, setNoEcho] = useState('secret')
  const [noEchoEntered, setNoEchoEntered] = useState(true)
  const noEchoInput = useRef<HTMLInputElement>(null)
  const [upper, setUpper] = useState('mixed Case')
  const output = runAccept({
    simple,
    beforeTimeout: timedOut ? null : beforeTimeout,
    autoSkip,
    autoSkipAccepted,
    noEcho: noEchoEntered ? noEcho : null,
    upper,
  })

  return (
    <section aria-labelledby="accept-cbl">
      <h3 id="accept-cbl">accept.cbl</h3>
      <label className="field">
        Simple accept
        <input value={simple} onChange={(e) => setSimple(e.target.value)} />
      </label>
      <div style={row}>
        <label className="field">
          TIMEOUT 3
          <input
            value={beforeTimeout}
            maxLength={16}
            disabled={timedOut}
            onChange={(e) => setBeforeTimeout(e.target.value)}
          />
        </label>
        <label style={{ alignSelf: 'center' }}>
          <input
            type="checkbox"
            checked={timedOut}
            onChange={(e) => setTimedOut(e.target.checked)}
          />{' '}
          Let the 3 seconds expire
        </label>
      </div>
      <div style={row}>
        <form onSubmit={(e) => {
          e.preventDefault()
          setAutoSkipAccepted(true)
          noEchoInput.current?.focus()
        }}>
          <label className="field">
            AUTO-SKIP (16 characters or Enter)
            <input
              value={autoSkip}
              maxLength={16}
              onChange={(e) => {
                const value = e.target.value
                setAutoSkip(value)
                setAutoSkipAccepted(value.length === 16)
                if (value.length === 16) noEchoInput.current?.focus()
              }}
            />
          </label>
        </form>
        <form onSubmit={(e) => (e.preventDefault(), setNoEchoEntered(true))}>
          <label className="field">
            NO-ECHO (Enter to accept)
            <input
              ref={noEchoInput}
              type="password"
              value={noEcho}
              maxLength={16}
              onChange={(e) => (setNoEcho(e.target.value), setNoEchoEntered(false))}
            />
          </label>
        </form>
        <label className="field">
          UPPER
          <input value={upper} maxLength={16} onChange={(e) => setUpper(e.target.value)} />
        </label>
      </div>
      <Console label="accept.cbl console" lines={output.console} />
      <Console label="accept.cbl screen" lines={output.screen} />
    </section>
  )
}

function AcceptSecureExample() {
  const [password, setPassword] = useState('password')
  const [entered, setEntered] = useState(true)
  return (
    <section aria-labelledby="accept-secure-cbl">
      <h3 id="accept-secure-cbl">accept-secure.cbl</h3>
      <form onSubmit={(e) => (e.preventDefault(), setEntered(true))}>
        <label className="field">
          Enter password (SECURE, Enter to accept)
          <input
            type="password"
            value={password}
            maxLength={16}
            onChange={(e) => (setPassword(e.target.value), setEntered(false))}
          />
        </label>
      </form>
      <Console label="accept-secure.cbl screen" lines={runAcceptSecure(password, entered)} />
    </section>
  )
}

function AcceptFromExample() {
  const [typedArgs, setTypedArgs] = useState('"this is one cmd arg" these are individual')
  const [envBefore, setEnvBefore] = useState('')
  const [userName, setUserName] = useState('erik')
  const [consoleValue, setConsoleValue] = useState('value')
  const [lines, setLines] = useState(24)
  const [columns, setColumns] = useState(80)
  const [now, setNow] = useState(() => new Date())
  const output = runAcceptFrom({
    args: splitArgs(typedArgs),
    envBefore,
    now,
    userName,
    consoleValue,
    lines,
    columns,
  })

  return (
    <section aria-labelledby="accept-from-cbl">
      <h3 id="accept-from-cbl">accept_from.cbl</h3>
      <label className="field">
        Command-line arguments
        <input value={typedArgs} onChange={(e) => setTypedArgs(e.target.value)} />
      </label>
      <div style={row}>
        <label className="field">
          COB_TEST_ENV_KEY at start (empty = not set)
          <input value={envBefore} onChange={(e) => setEnvBefore(e.target.value)} />
        </label>
        <label className="field">
          User name
          <input value={userName} onChange={(e) => setUserName(e.target.value)} />
        </label>
        <label className="field">
          Enter value (FROM CONSOLE)
          <input value={consoleValue} onChange={(e) => setConsoleValue(e.target.value)} />
        </label>
      </div>
      <div style={row}>
        <label className="field">
          Terminal lines
          <input
            type="number"
            min={1}
            max={255}
            value={lines}
            onChange={(e) => setLines(Math.min(255, Math.max(1, Number(e.target.value) || 1)))}
          />
        </label>
        <label className="field">
          Terminal columns
          <input
            type="number"
            min={1}
            max={255}
            value={columns}
            onChange={(e) => setColumns(Math.min(255, Math.max(1, Number(e.target.value) || 1)))}
          />
        </label>
      </div>
      <button type="button" onClick={() => setNow(new Date())}>
        Run again (refresh date and time)
      </button>
      <Console label="accept_from.cbl console" lines={output.console} />
      <Console label="accept_from.cbl screen" lines={output.screen} />
    </section>
  )
}

export default function Page() {
  return (
    <ExamplePage slug="accept">
      <p>
        Each program first prints in line mode; once an ACCEPT or DISPLAY uses AT, GnuCOBOL switches
        to screen mode and draws on a cleared terminal, shown in the second block.
      </p>
      <AcceptExample />
      <AcceptSecureExample />
      <AcceptFromExample />
    </ExamplePage>
  )
}
