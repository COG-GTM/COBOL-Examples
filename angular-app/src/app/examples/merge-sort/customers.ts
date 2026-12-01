import { picNine, picX } from '../../lib/pic';

/** f-customer-record layout from merge_sort_test.cbl. */
export interface CustomerRecord {
  customerId: number; // pic 9(5)
  lastName: string; // pic x(50)
  firstName: string; // pic x(50)
  contractId: number; // pic 9(5)
  comment: string; // pic x(25)
}

/** test-file-1.txt ("east") records, in the order the COBOL program writes them. */
export const EAST_CUSTOMERS: readonly CustomerRecord[] = [
  {
    customerId: 1,
    lastName: 'last-1',
    firstName: 'first-1',
    contractId: 5423,
    comment: 'comment-1',
  },
  {
    customerId: 5,
    lastName: 'last-5',
    firstName: 'first-5',
    contractId: 12323,
    comment: 'comment-5',
  },
  {
    customerId: 10,
    lastName: 'last-10',
    firstName: 'first-10',
    contractId: 653,
    comment: 'comment-10',
  },
  {
    customerId: 50,
    lastName: 'last-50',
    firstName: 'first-50',
    contractId: 5050,
    comment: 'comment-50',
  },
  {
    customerId: 25,
    lastName: 'last-25',
    firstName: 'first-25',
    contractId: 7725,
    comment: 'comment-25',
  },
  {
    customerId: 75,
    lastName: 'last-75',
    firstName: 'first-75',
    contractId: 1175,
    comment: 'comment-75',
  },
];

/** test-file-2.txt ("west") records, in the order the COBOL program writes them. */
export const WEST_CUSTOMERS: readonly CustomerRecord[] = [
  {
    customerId: 999,
    lastName: 'last-999',
    firstName: 'first-999',
    contractId: 1610,
    comment: 'comment-99',
  },
  {
    customerId: 3,
    lastName: 'last-03',
    firstName: 'first-03',
    contractId: 3331,
    comment: 'comment-03',
  },
  {
    customerId: 30,
    lastName: 'last-30',
    firstName: 'first-30',
    contractId: 8765,
    comment: 'comment-30',
  },
  {
    customerId: 85,
    lastName: 'last-85',
    firstName: 'first-85',
    contractId: 4567,
    comment: 'comment-85',
  },
  {
    customerId: 24,
    lastName: 'last-24',
    firstName: 'first-24',
    contractId: 247,
    comment: 'comment-24',
  },
];

/** The fixed-width line the COBOL program DISPLAYs for a record. */
export function toFixedRecord(record: CustomerRecord): string {
  return (
    picNine(record.customerId, 5) +
    picX(record.lastName, 50) +
    picX(record.firstName, 50) +
    picNine(record.contractId, 5) +
    picX(record.comment, 25)
  );
}
