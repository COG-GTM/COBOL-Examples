const NON_EXIT_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'])

/** Whether a key press answers a "press a key" prompt; focus navigation and bare modifiers do not. */
export function isExitKey(event: { key: string }) {
  return !NON_EXIT_KEYS.has(event.key)
}
