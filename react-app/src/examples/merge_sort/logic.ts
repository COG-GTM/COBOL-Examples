import { pic9, picX } from '../../cobol/fields.ts'

/** One customer record: `05` items of the program's 135-character FD records. */
export interface CustomerRecord {
  id: number
  lastName: string
  firstName: string
  contractId: number
  comment: string
}

/** The records `create-test-data` writes to test-file-1.txt. */
export const EAST_RECORDS: CustomerRecord[] = [
  { id: 1, lastName: 'last-1', firstName: 'first-1', contractId: 5423, comment: 'comment-1' },
  { id: 5, lastName: 'last-5', firstName: 'first-5', contractId: 12323, comment: 'comment-5' },
  { id: 10, lastName: 'last-10', firstName: 'first-10', contractId: 653, comment: 'comment-10' },
  { id: 50, lastName: 'last-50', firstName: 'first-50', contractId: 5050, comment: 'comment-50' },
  { id: 25, lastName: 'last-25', firstName: 'first-25', contractId: 7725, comment: 'comment-25' },
  { id: 75, lastName: 'last-75', firstName: 'first-75', contractId: 1175, comment: 'comment-75' },
]

/** The records `create-test-data` writes to test-file-2.txt. */
export const WEST_RECORDS: CustomerRecord[] = [
  { id: 999, lastName: 'last-999', firstName: 'first-999', contractId: 1610, comment: 'comment-99' },
  { id: 3, lastName: 'last-03', firstName: 'first-03', contractId: 3331, comment: 'comment-03' },
  { id: 30, lastName: 'last-30', firstName: 'first-30', contractId: 8765, comment: 'comment-30' },
  { id: 85, lastName: 'last-85', firstName: 'first-85', contractId: 4567, comment: 'comment-85' },
  { id: 24, lastName: 'last-24', firstName: 'first-24', contractId: 247, comment: 'comment-24' },
]

const ID = { start: 0, end: 5 }
const CONTRACT_ID = { start: 105, end: 110 }

/** The record as written to the file: 9(5) x(50) x(50) 9(5) x(25). */
export function formatRecord(record: CustomerRecord): string {
  return (
    pic9(record.id, 5) +
    picX(record.lastName, 50) +
    picX(record.firstName, 50) +
    pic9(record.contractId, 5) +
    picX(record.comment, 25)
  )
}

function key(record: string, field: { start: number; end: number }): string {
  return record.slice(field.start, field.end)
}

// GnuCOBOL sorts both MERGE and SORT input, keeping records with equal keys in input order
// (file 1 before file 2), even when an input file is not in key order.
function sortOn(records: string[], field: { start: number; end: number }, descending: boolean) {
  const direction = descending ? -1 : 1
  return [...records].sort((a, b) => direction * key(a, field).localeCompare(key(b, field)))
}

/** MERGE ... ON ASCENDING KEY f-customer-id USING file-1 file-2. */
export function mergeById(file1: string[], file2: string[]): string[] {
  return sortOn([...file1, ...file2], ID, false)
}

/** SORT ... ON DESCENDING KEY f-customer-contract-id. */
export function sortByContractIdDescending(records: string[]): string[] {
  return sortOn(records, CONTRACT_ID, true)
}

/** The program's DISPLAY output for the given contents of test-file-1.txt and test-file-2.txt. */
export function run(file1: CustomerRecord[] = EAST_RECORDS, file2: CustomerRecord[] = WEST_RECORDS) {
  const merged = mergeById(file1.map(formatRecord), file2.map(formatRecord))
  const sorted = sortByContractIdDescending(merged)
  return [
    'Creating test data files...',
    'Merging and sorting files...',
    ...merged,
    'Sorting merged file on descending contract id....',
    ...sorted,
    'Done.',
  ]
}
