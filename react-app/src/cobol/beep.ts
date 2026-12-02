/** Sound the terminal bell (DISPLAY ... WITH BELL) through Web Audio, when the browser has it. */
export function beep(): void {
  const AudioContextClass = globalThis.AudioContext
  if (!AudioContextClass) return
  try {
    const context = new AudioContextClass()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = 880
    gain.gain.value = 0.1
    oscillator.connect(gain).connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 0.15)
    oscillator.onended = () => void context.close()
  } catch {
    // No audio (blocked or unsupported): the border flash still shows the bell.
  }
}
