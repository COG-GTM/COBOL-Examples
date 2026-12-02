import { picX } from '../../cobol/fields.ts'
import { trim } from '../../cobol/intrinsics.ts'

export const DEFAULT_VALUE = '    hello world       '
const STARS = '******************************'

/** trim.cbl with `ws-test-string-1` (PIC X(30)) set to `value`. */
export function run(value: string): string[] {
  const s1 = picX(value, 30)
  return [
    `--${s1}--`,
    `--${trim(s1)}--`,
    `--${trim(s1, 'leading')}--`,
    `--${trim(s1, 'trailing')}--`,
    STARS,
    s1,
    STARS,
    picX(trim(s1), 30),
    STARS,
    picX(trim(s1, 'leading'), 30),
    STARS,
    picX(trim(s1, 'trailing'), 30),
    `--${'    String literal    '}--`,
    `--${trim('   String literal    ')}--`,
    `--${trim('     String literal   ', 'leading')}--`,
    `--${trim('   String literal    ', 'trailing')}--`,
  ]
}
