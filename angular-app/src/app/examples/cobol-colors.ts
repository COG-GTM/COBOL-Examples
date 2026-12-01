/** The eight GnuCOBOL screen colours (COB-COLOR-BLACK = 0 ... COB-COLOR-WHITE = 7). */
export const COBOL_COLORS = [
  { code: 0, name: 'black', css: '#000000' },
  { code: 1, name: 'blue', css: '#1e3fbf' },
  { code: 2, name: 'green', css: '#1f9d3a' },
  { code: 3, name: 'cyan', css: '#1fa6b5' },
  { code: 4, name: 'red', css: '#c62828' },
  { code: 5, name: 'magenta', css: '#a02ab0' },
  { code: 6, name: 'brown/yellow', css: '#c8a400' },
  { code: 7, name: 'white', css: '#e6e6e6' },
] as const;

export function cobolColor(code: number): string {
  return COBOL_COLORS[Math.min(Math.max(Math.trunc(code), 0), 7)].css;
}
