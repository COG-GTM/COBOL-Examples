const NON_EXIT_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock'])

interface KeyPress {
  key: string
  ctrlKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  getModifierState?: (key: 'AltGraph') => boolean
}

/** Whether a key press answers a "press a key" prompt; focus navigation, modifiers and browser shortcuts do not. */
export function isExitKey(event: KeyPress) {
  if (NON_EXIT_KEYS.has(event.key)) return false
  // AltGr reports Ctrl+Alt on some platforms but types a character, as Option does on macOS.
  const altGraph = event.getModifierState?.('AltGraph') || (event.ctrlKey && event.altKey)
  return !event.metaKey && !(event.ctrlKey && !altGraph)
}
