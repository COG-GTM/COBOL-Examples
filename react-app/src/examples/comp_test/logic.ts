import { acceptPic9, pic9 } from '../../cobol/fields.ts'

/** MOVE to PIC ZZ9: leading zeros become spaces, the last digit always shows. */
export function editZZ9(value: number): string {
  return String(Math.trunc(Math.abs(value)) % 1000).padStart(3, ' ')
}

/** comp_test.cbl given the value typed at its INPUT prompt. */
export function run(input: string): string[] {
  const comp = 12 * 2
  const accepted = acceptPic9(input, 3)
  return [
    `COMP: ${pic9(comp, 3)}`,
    `DISP:${pic9(comp, 3)}`,
    `DYNA:${editZZ9(comp)}`,
    `INPUT: ${input}`,
    `INPUT: ${pic9(accepted, 3)}`,
    `COMP: ${pic9(accepted, 3)}`,
  ]
}
