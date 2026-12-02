import gnucobolOutput from './gnucobol-output.txt?raw'
import { DEFAULT_VALUE, run } from './logic.ts'

describe('trim', () => {
  it('matches the GnuCOBOL output for the original value', () => {
    expect(run(DEFAULT_VALUE)).toEqual(gnucobolOutput.trimEnd().split(/\r?\n/))
  })

  it('truncates input to the 30-character field', () => {
    const [first] = run(`  ${'x'.repeat(40)}`)
    expect(first).toBe(`--  ${'x'.repeat(28)}--`)
  })

  it('trims an all-space field to nothing', () => {
    expect(run('').slice(1, 4)).toEqual(['----', '----', '----'])
  })
})
