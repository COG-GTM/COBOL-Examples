import { runAccept, runAcceptFrom, runAcceptSecure } from './logic.ts'

// Screen output pinned against `cobc -x` runs driven through an 80x24 pseudo-terminal.
const pad = (text: string, width: number) => text.padEnd(width)

describe('accept.cbl', () => {
  const inputs = {
    simple: 'test',
    beforeTimeout: 'typed',
    autoSkip: 'short',
    autoSkipAccepted: true,
    noEcho: 'secret',
    upper: 'abc',
  }

  it('prints the line-mode part', () => {
    expect(runAccept(inputs).console).toEqual([
      'Simple accept. Enter a value: test',
      `You entered: ${pad('test', 16)}`,
      'Press any key to enter screen mode.',
    ])
  })

  it('shows the screen with input typed before the timeout', () => {
    expect(runAccept(inputs).screen).toEqual([
      'Enter value or wait 3 seconds: typed',
      'You entered: typed',
      'Enter 16 chars to auto skip: short',
      'You entered: short',
      'Enter a value (no echo):',
      'You entered: secret',
      'Enter a value: ABC',
      'You entered: ABC',
      'end of program, please press a key to exit',
    ])
  })

  it('blanks the field when the timeout expires and stops auto-skip at 16 chars', () => {
    const { screen } = runAccept({
      ...inputs,
      beforeTimeout: null,
      autoSkip: '1234567890123456789',
      upper: 'mixed Case',
    })
    expect(screen.slice(0, 4)).toEqual([
      'Enter value or wait 3 seconds:',
      'You entered:',
      'Enter 16 chars to auto skip: 1234567890123456',
      'You entered: 1234567890123456',
    ])
    expect(screen[6]).toBe('Enter a value: MIXED CASE')
  })

  it('truncates the simple accept to PIC X(16)', () => {
    expect(runAccept({ ...inputs, simple: 'abcdefghijklmnopqrs' }).console[1]).toBe(
      'You entered: abcdefghijklmnop',
    )
  })

  it('leaves the NO-ECHO value off the screen until Enter is pressed', () => {
    const { screen } = runAccept({ ...inputs, noEcho: null })
    expect(screen[4]).toBe('Enter a value (no echo):')
    expect(screen[5]).toBe('')
    expect(screen.join('\n')).not.toContain('secret')
  })
})

describe('accept-secure.cbl', () => {
  it('echoes asterisks but stores the plain text', () => {
    expect(runAcceptSecure('password')).toEqual([
      'Enter password: ********',
      '   You entered: password',
      'end of program, please press a key to exit',
    ])
  })

  it('shows only asterisks until Enter is pressed', () => {
    expect(runAcceptSecure('passw', false)).toEqual(['Enter password: *****'])
  })
})

describe('accept_from.cbl', () => {
  const base = {
    args: ['this is one cmd arg', 'these', 'are', 'individual'],
    envBefore: '',
    now: new Date(2026, 11, 2, 18, 17, 25, 440),
    userName: 'ubuntu',
    consoleValue: 'myval',
    lines: 24,
    columns: 80,
  }

  it('prints every ACCEPT ... FROM value', () => {
    expect(runAcceptFrom(base).console).toEqual([
      ' ',
      'ACCEPT... FROM... Example Program',
      '---------------------------------',
      'Pass command line parameters to demo that feature',
      ' ',
      `accept from command-line: ${pad('this is one cmd arg these are individual', 50)}`,
      `accept from argument-number: ${pad('000000004', 50)}`,
      `accept from argument-value: ${pad('this is one cmd arg', 50)}`,
      `accept from argument-value: ${pad('these', 50)}`,
      `accept from argument-value: ${pad('are', 50)}`,
      `accept from argument-value: ${pad('individual', 50)}`,
      'Before environment setting set:',
      `accept from environment: ${pad('', 50)}`,
      `accept from exception status: ${pad('000001537', 50)}`,
      'After environment setting set:',
      `accept from environment: ${pad('NOW SET!', 50)}`,
      `accept from date: ${pad('261202', 50)}`,
      `accept from date yyyymmdd: ${pad('20261202', 50)}`,
      `accept from day: ${pad('26336', 50)}`,
      `accept from day yyyyddd: ${pad('2026336', 50)}`,
      `accept from time: ${pad('18172544', 50)}`,
      `accept from day-of-week: ${pad('3', 50)}`,
      `accept from user name: ${pad('ubuntu', 50)}`,
      'Enter value: myval',
      `accept from console: ${pad('myval', 50)}`,
      'Press enter to enter screen mode.',
    ])
  })

  it('shows the screen size in screen mode', () => {
    expect(runAcceptFrom(base).screen).toEqual([
      '',
      'accept from lines: 024',
      'accept from columns: 080',
      'Using CBL_GET_SCR_SIZE instead:',
      'Num lines:   024',
      'Num cols:    080',
      'end of program, please press a key to exit',
    ])
  })

  it('reads a preset environment variable without an exception', () => {
    const lines = runAcceptFrom({ ...base, args: [], envBefore: 'preset' }).console
    expect(lines).toContain(`accept from argument-number: ${pad('000000000', 50)}`)
    expect(lines).toContain(`accept from environment: ${pad('preset', 50)}`)
    expect(lines).toContain(`accept from exception status: ${pad('000000000', 50)}`)
    expect(lines.some((l) => l.startsWith('accept from argument-value'))).toBe(false)
  })

  it('counts Sunday as day 7 and Jan 1 as day 001', () => {
    const lines = runAcceptFrom({ ...base, now: new Date(2023, 0, 1, 0, 0, 0, 0) }).console
    expect(lines).toContain(`accept from day: ${pad('23001', 50)}`)
    expect(lines).toContain(`accept from day-of-week: ${pad('7', 50)}`)
  })
})
