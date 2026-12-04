export function playProductAddedSound(): void {
  try {
    const audio = new AudioContext()
    const oscillator = audio.createOscillator()
    const volume = audio.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(880, audio.currentTime)
    volume.gain.setValueAtTime(0.06, audio.currentTime)
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09)
    oscillator.connect(volume)
    volume.connect(audio.destination)
    oscillator.onended = () => void audio.close()
    oscillator.start()
    oscillator.stop(audio.currentTime + 0.09)
  } catch (error) {
    console.warn('[pos] No se pudo reproducir el sonido de producto agregado:', error)
  }
}
