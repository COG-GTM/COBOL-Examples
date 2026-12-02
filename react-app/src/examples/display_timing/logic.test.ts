import { averageLines, computeDiff, redraw, timeOfDay } from './logic.ts'

// Expected values come from a harness that runs the program's compute-and-display-diff and
// compute-and-display-average paragraphs, compiled with cobc 3.1.2, on fixed start/end times.
const RUNS: [string, string, string][] = [
  ['10304512', '10304698', '00000186'],
  ['10305990', '10310105', '00000115'],
  ['10305999', '10310001', '00000202'],
  ['23595950', '00000020', '00000270'],
  ['10000000', '10000000', '00000000'],
  ['10000050', '10000149', '00000099'],
  ['10000000', '10000099', '00000099'],
  ['10000000', '10000099', '00000099'],
  ['10000000', '10000099', '00000099'],
  ['10000000', '10000099', '00000099'],
]

describe('display_timing', () => {
  it('formats ACCEPT FROM TIME as HHMMSSss', () => {
    expect(timeOfDay(new Date(2024, 0, 1, 9, 5, 7, 459))).toBe('09050745')
  })

  it.each(RUNS)('computes the difference between %s and %s as %s', (start, end, diff) => {
    expect(computeDiff(start, end)).toBe(diff)
  })

  it('averages seconds and hundredths separately', () => {
    expect(averageLines(RUNS.map(([, , diff]) => diff))).toEqual([
      '000000006668',
      '000000000066',
      '00.66',
    ])
  })

  it('writes every cell of the 20x80 area once per refresh, the same with both methods', () => {
    for (const method of ['at', 'line-column'] as const) {
      const writes: string[] = []
      redraw((line, column) => writes.push(`${line},${column}`), method, 2)
      expect(writes).toHaveLength(2 * 20 * 80)
      expect(writes[0]).toBe('1,1')
      expect(writes[1599]).toBe('20,80')
    }
  })
})
