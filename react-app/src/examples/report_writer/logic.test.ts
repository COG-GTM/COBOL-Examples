import inputTxt from '../../../../report_writer/input.txt?raw'
import emptyProgramOutput from './fixtures/empty-program-output.txt?raw'
import programOutput from './fixtures/program-output.txt?raw'
import reportEmpty from './fixtures/report-empty.txt?raw'
import reportIrregularLines from './fixtures/report-irregular-lines.txt?raw'
import reportTwoPages from './fixtures/report-two-pages.txt?raw'
import report from './fixtures/report.txt?raw'
import { readRecords, run } from './logic.ts'

// Fixtures are the real console output and report.txt of report_test.cbl compiled with
// GnuCOBOL 3.1.2 and run against the input described in each test.
function lines(output: string): string[] {
  return output.replace(/\r?\n$/, '').split(/\r?\n/)
}

describe('report_writer', () => {
  it('drops CRLF terminators like GnuCOBOL instead of keeping the carriage return', () => {
    expect(readRecords('003345Test Name2          PHY1\r\n003346Other Name          MAT12\r\n')).toEqual([
      '003345Test Name2          PHY1 ',
      '003346Other Name          MAT12',
    ])
  })

  it('prints and writes exactly what the COBOL program does for input.txt', () => {
    const result = run(inputTxt)
    expect(result.display).toEqual(lines(programOutput))
    expect(result.report).toEqual(lines(report))
  })

  it('continues on a second page after 37 detail lines', () => {
    const input = Array.from(
      { length: 45 },
      (_, i) => `${String(i + 1).padStart(6, '0')}${`Name ${i + 1}`.padEnd(20)}MAT${String((i + 1) % 100).padStart(2, '0')}\n`,
    ).join('')
    const result = run(input)
    expect(result.display.filter((line) => line === 'Generate report line.')).toHaveLength(46)
    expect(result.report).toEqual(lines(reportTwoPages))
  })

  it('pads short lines, truncates long ones and zero-fills spaces in numeric fields', () => {
    const input =
      ' 1 2 3Al                  M  1 \n-1.2+3x                      -.\nABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJ\n12\n\n'
    expect(run(input).report).toEqual(lines(reportIrregularLines))
  })

  it('still generates one line from the blank record area when input.txt is empty', () => {
    const result = run('')
    expect(result.display).toEqual(lines(emptyProgramOutput))
    expect(result.report).toEqual(lines(reportEmpty))
  })

  it('reads a final line without a trailing newline', () => {
    expect(readRecords('000001A\n000002B')).toHaveLength(2)
  })
})
