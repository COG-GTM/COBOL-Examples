/** Helpers that mimic COBOL PICTURE clause storage and editing rules. */

/** MOVE to a PIC X(n) field: left-justified, truncated on the right, space-filled. */
export function picX(value: string, length: number): string {
  return value.length >= length ? value.slice(0, length) : value.padEnd(length, ' ');
}

/** MOVE to a PIC X(n) JUSTIFIED RIGHT field: truncated on the left, space-filled on the left. */
export function picXJustifiedRight(value: string, length: number): string {
  return value.length >= length ? value.slice(value.length - length) : value.padStart(length, ' ');
}

/** MOVE to an unsigned PIC 9(n) field: sign and decimals dropped, high-order digits truncated. */
export function picNineValue(value: number, digits: number): number {
  return Math.trunc(Math.abs(value)) % 10 ** digits;
}

/** DISPLAY of a PIC 9(n) field: zero-filled to n digits. */
export function picNine(value: number, digits: number): string {
  return String(picNineValue(value, digits)).padStart(digits, '0');
}

/** DISPLAY of a zero-suppressed PIC Z(n-1)9 field: leading zeros replaced by spaces. */
export function picZ9(value: number, digits: number): string {
  return String(picNineValue(value, digits)).padStart(digits, ' ');
}

/** Bytes used by GnuCOBOL for an unsigned binary (COMP) field with the given digit count. */
export function compByteLength(digits: number): number {
  if (digits <= 2) return 1;
  if (digits <= 4) return 2;
  if (digits <= 9) return 4;
  return 8;
}

/** Big-endian binary storage of a COMP field, as hex bytes. */
export function compBytes(value: number, digits: number): string[] {
  const length = compByteLength(digits);
  let remaining = BigInt(picNineValue(value, digits));
  const bytes: string[] = [];
  for (let i = 0; i < length; i++) {
    bytes.unshift(
      Number(remaining & 0xffn)
        .toString(16)
        .padStart(2, '0')
        .toUpperCase(),
    );
    remaining >>= 8n;
  }
  return bytes;
}

/** Renders spaces visibly so fixed-width fields can be inspected in the UI. */
export function showSpaces(value: string): string {
  return value.replace(/ /g, '\u00b7');
}
