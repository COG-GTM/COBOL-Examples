/** f-test-record: student id 9(6), name x(20), major xxx, number of courses 99. */
export const RECORD_LENGTH = 31

const PAGE_LIMIT = 66
const FIRST_DETAIL = 6
const LAST_DETAIL = 42
const DETAILS_PER_PAGE = LAST_DETAIL - FIRST_DETAIL + 1
// GnuCOBOL 3.1 starts each following page on line 66 of the previous one.
const PAGE_ADVANCE = PAGE_LIMIT - 1

/** Reads a LINE SEQUENTIAL file: short lines are padded with spaces, long lines truncated. */
export function readRecords(text: string): string[] {
  if (text === '') return []
  return text
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
    .map((line) => line.slice(0, RECORD_LENGTH).padEnd(RECORD_LENGTH, ' '))
}

/** MOVE of an unsigned PIC 9 field to PIC 9: GnuCOBOL turns spaces into zeros and copies the rest. */
function numericSource(field: string): string {
  return field.replaceAll(' ', '0')
}

/** PIC ZZ9: zero suppression on the two leading digits. */
function zz9(value: number): string {
  return String(value % 1000).padStart(3, ' ')
}

function placeAt(line: string, column: number, text: string): string {
  return line.padEnd(column - 1, ' ') + text
}

/** The `report-line` detail group for one record. */
export function detailLine(record: string): string {
  let line = ''
  line = placeAt(line, 4, numericSource(record.slice(0, 6)))
  line = placeAt(line, 15, record.slice(6, 26))
  line = placeAt(line, 40, record.slice(26, 29))
  line = placeAt(line, 46, numericSource(record.slice(29, 31)))
  return line.trimEnd()
}

/** report.txt as written by INITIATE, GENERATE for each record and TERMINATE. */
export function buildReport(generated: string[]): string[] {
  const pages = Math.max(1, Math.ceil(generated.length / DETAILS_PER_PAGE))
  const report: string[] = Array.from({ length: pages * PAGE_ADVANCE + 1 }, () => '')
  report[0] = placeAt('', 44, 'Customer Order Report')
  report[1] = placeAt(placeAt('', 100, 'PAGE'), 105, zz9(1))
  generated.forEach((record, index) => {
    const page = Math.floor(index / DETAILS_PER_PAGE)
    const lineOnPage = FIRST_DETAIL + (index % DETAILS_PER_PAGE)
    report[page * PAGE_ADVANCE + lineOnPage - 1] = detailLine(record)
  })
  return report
}

/** Runs the program against the given contents of input.txt. */
export function run(inputText: string): { display: string[]; report: string[] } {
  const records = readRecords(inputText)
  // The loop GENERATEs once more after AT END, with the record area still holding the last
  // record read (spaces when the file is empty), so the last line is always printed twice.
  const generated = [...records, records.at(-1) ?? ' '.repeat(RECORD_LENGTH)]
  return {
    display: [
      'Starting test report program.',
      'Init test report.',
      ...generated.map(() => 'Generate report line.'),
      'Terminate report.',
      'Done.',
    ],
    report: buildReport(generated),
  }
}
