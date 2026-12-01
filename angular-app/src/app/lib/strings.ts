export type TrimMode = 'both' | 'leading' | 'trailing';

/** FUNCTION TRIM(value [LEADING|TRAILING]). */
export function cobolTrim(value: string, mode: TrimMode = 'both'): string {
  switch (mode) {
    case 'leading':
      return value.replace(/^ +/, '');
    case 'trailing':
      return value.replace(/ +$/, '');
    default:
      return value.replace(/^ +| +$/g, '');
  }
}

/** Alphanumeric IS NUMERIC class test: every character must be a digit 0-9. */
export function isNumericClass(value: string): boolean {
  return /^[0-9]+$/.test(value);
}

/**
 * FUNCTION NUMVAL: converts a display string such as " -12.50", "12.5-", "7 CR" to a number.
 * Returns null when the string is not a valid NUMVAL argument.
 */
export function numval(value: string): number | null {
  const match = /^ *(?:([+-]) *)?(\d+\.?\d*|\.\d+) *(?:([+-]|CR|DB))? *$/i.exec(value);
  if (!match) return null;
  const [, leadingSign, digits, trailingSign] = match;
  if (leadingSign && trailingSign) return null;
  const negative =
    leadingSign === '-' || trailingSign === '-' || /^(CR|DB)$/i.test(trailingSign ?? '');
  const result = Number(digits);
  return negative ? -result : result;
}

/** Splits a command line into arguments, honouring single and double quotes. */
export function splitCommandLine(commandLine: string): string[] {
  const args: string[] = [];
  let current: string | null = null;
  let quote: string | null = null;
  for (const ch of commandLine) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current ??= '';
    } else if (/\s/.test(ch)) {
      if (current !== null) args.push(current);
      current = null;
    } else {
      current = (current ?? '') + ch;
    }
  }
  if (current !== null) args.push(current);
  return args;
}

/** INSPECT ... TALLYING counter FOR ALL "needle" (case-insensitive like the COBOL example). */
export function tallyAll(haystack: string, needle: string): number {
  if (!needle) return 0;
  return haystack.toLowerCase().split(needle.toLowerCase()).length - 1;
}
