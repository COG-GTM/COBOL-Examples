import { acceptPic9, picX } from '../../cobol/fields.ts'
import { displayComp2, numval } from '../../cobol/intrinsics.ts'

/** numval_test.cbl: NUMVAL of a PIC X(10) value plus a PIC 9(10) value, into a COMP-2 total. */
export function run(first: string, second: string): string[] {
  const total = numval(picX(first, 10)) + acceptPic9(second, 10)
  return [`Enter first number: ${first}`, `Enter second number: ${second}`, `Total: ${displayComp2(total)}`]
}
