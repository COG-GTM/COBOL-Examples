import duplicateKeysOutput from './fixtures/duplicate-keys-output.txt?raw'
import programOutput from './fixtures/program-output.txt?raw'
import { formatRecord, run, type CustomerRecord } from './logic.ts'

// Fixtures are the real output of merge_sort_test.cbl compiled with GnuCOBOL 3.1.2.
function lines(output: string): string[] {
  return output.replace(/\r?\n$/, '').split(/\r?\n/)
}

function customer(id: number, lastName: string, contractId: number, comment: string): CustomerRecord {
  return { id, lastName, firstName: 'x', contractId, comment }
}

describe('merge_sort', () => {
  it('prints exactly what the COBOL program prints for its own test data', () => {
    expect(run()).toEqual(lines(programOutput))
  })

  it('keeps records with equal keys in input order, file 1 first', () => {
    // Output of the program with create-test-data skipped and these files supplied instead.
    const file1 = [
      customer(5, 'a1', 100, 'f1-first'),
      customer(5, 'a2', 200, 'f1-second'),
      customer(2, 'b', 100, 'f1-third'),
    ]
    const file2 = [
      customer(5, 'c1', 100, 'f2-first'),
      customer(2, 'd', 300, 'f2-second'),
      customer(5, 'c2', 200, 'f2-third'),
    ]
    expect(run(file1, file2).slice(1)).toEqual(lines(duplicateKeysOutput))
  })

  it('formats 135-character records, truncating oversized fields like MOVE does', () => {
    const record = formatRecord({
      id: 1234567,
      lastName: 'L'.repeat(60),
      firstName: 'first',
      contractId: 42,
      comment: 'c',
    })
    expect(record).toHaveLength(135)
    expect(record.slice(0, 5)).toBe('34567')
    expect(record.slice(5, 55)).toBe('L'.repeat(50))
    expect(record.slice(105, 110)).toBe('00042')
  })

  it('prints only the headings when both files are empty', () => {
    expect(run([], [])).toEqual([
      'Creating test data files...',
      'Merging and sorting files...',
      'Sorting merged file on descending contract id....',
      'Done.',
    ])
  })
})
