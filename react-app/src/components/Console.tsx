interface ConsoleProps {
  /** One entry per DISPLAY line, exactly as the COBOL program would print it. */
  lines: string[]
  label?: string
}

export default function Console({ lines, label = 'Program output' }: ConsoleProps) {
  return (
    <figure className="console">
      <figcaption>{label}</figcaption>
      <pre role="log" aria-label={label}>
        {lines.length > 0 ? lines.join('\n') : ' '}
      </pre>
    </figure>
  )
}
