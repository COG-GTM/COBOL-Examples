import { runReadCmdLineArgs, runReadSpecificCmdLineArgs } from './logic.ts'

// Pinned against `cobc -x` runs of both programs.
describe('read_cmd_line_args', () => {
  it('prints the joined command line and spots --test in any case', () => {
    expect(runReadCmdLineArgs(['foo', '--TEST', 'a b'])).toEqual([
      ' ',
      "Pass arg '--test' for special message",
      `Full command line args: ${'foo --TEST a b'.padEnd(256)}`,
      "You entered the '--test' cmd arg!",
      ' ',
    ])
  })

  it('prints a blank command line when run without arguments', () => {
    expect(runReadCmdLineArgs([])).toEqual([
      ' ',
      "Pass arg '--test' for special message",
      `Full command line args: ${' '.repeat(256)}`,
      ' ',
    ])
  })

  it('only checks the first 256 characters', () => {
    expect(runReadCmdLineArgs(['x'.repeat(256), '--test'])).not.toContain(
      "You entered the '--test' cmd arg!",
    )
  })
})

describe('read_specific_cmd_line_args', () => {
  it('prints each argument in PIC X(99)', () => {
    expect(runReadSpecificCmdLineArgs(['foo', 'a b', 'c'])).toEqual([
      'foo'.padEnd(99),
      'a b'.padEnd(99),
      'c'.padEnd(99),
    ])
  })

  it('prints nothing without arguments', () => {
    expect(runReadSpecificCmdLineArgs([])).toEqual([])
  })
})
