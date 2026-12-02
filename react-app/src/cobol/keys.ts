const NON_EXIT_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'])

interface KeyPress {
  key: string
  ctrlKey?: boolean
  altKey?: boolean
  metaKey?: boolean
}

/** Whether a key press answers a "press a key" prompt; focus navigation, modifiers and browser shortcuts do not. */
export function isExitKey(event: KeyPress) {
  return !NON_EXIT_KEYS.has(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey
}
