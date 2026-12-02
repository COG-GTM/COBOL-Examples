// How a GnuCOBOL program sees its command line.

/**
 * Splits text typed after the program name into argv entries the way a POSIX shell would:
 * spaces, tabs and newlines (the default IFS) separate arguments, single or double quotes group
 * them, a backslash escapes (inside double quotes only before " \ $ or `).
 */
export function splitArgs(text: string): string[] {
  const args: string[] = []
  let current = ''
  let inArg = false
  let quote: '"' | "'" | null = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === quote) quote = null
      else if (ch === '\\' && quote === '"' && i + 1 < text.length && '"\\$`'.includes(text[i + 1]))
        current += text[++i]
      else current += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
      inArg = true
    } else if (ch === '\\' && i + 1 < text.length) {
      current += text[++i]
      inArg = true
    } else if (' \t\n'.includes(ch)) {
      if (inArg) args.push(current)
      current = ''
      inArg = false
    } else {
      current += ch
      inArg = true
    }
  }
  if (inArg) args.push(current)
  return args
}

/** ACCEPT ... FROM COMMAND-LINE: the arguments joined by single spaces (quotes are gone). */
export function commandLine(args: string[]): string {
  return args.join(' ')
}
