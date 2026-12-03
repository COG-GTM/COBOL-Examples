/** The screen position under a pointer event's target, if it is a ScreenView cell. */
export function cellFromEvent(event: { target: EventTarget | null }) {
  const target = event.target as HTMLElement | null
  const line = Number(target?.dataset?.line)
  const column = Number(target?.dataset?.column)
  return line && column ? { line, column } : null
}
