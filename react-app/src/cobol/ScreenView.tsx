import type { HTMLAttributes, Ref } from 'react'
import type { Screen } from './screen.ts'
import './screen.css'

interface ScreenViewProps extends HTMLAttributes<HTMLDivElement> {
  screen: Screen
  /** Accessible name of the terminal. */
  label: string
  ref?: Ref<HTMLDivElement>
}

/**
 * Renders a virtual COBOL screen as a terminal grid. Every cell carries `data-line` and
 * `data-column` (1-based) so pages can map pointer events back to screen positions.
 */
export default function ScreenView({ screen, label, className, ...rest }: ScreenViewProps) {
  return (
    <div
      {...rest}
      className={className ? `cobol-screen ${className}` : 'cobol-screen'}
      role="group"
      aria-label={label}
    >
      {screen.cells.map((row, i) => (
        <div className="cobol-screen-row" key={i}>
          {row.map((cell, j) => (
            <span
              key={j}
              data-line={i + 1}
              data-column={j + 1}
              className={`fg-${cell.fg}${cell.highlight ? ' hl' : ''} bg-${cell.bg}`}
            >
              {cell.ch}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
