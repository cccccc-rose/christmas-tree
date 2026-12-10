// Music engine: a built-in "Jingle Bells" (public domain) synthesized with Web Audio,
// or a local file the user picks. An analyser feeds `energy` (0–1) so lights pulse to the beat.

const NOTE = { C3: 130.81, F3: 174.61, G3: 196.0, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0 }

const A = [
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
]
const MELODY = [
  ...A,
  ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1],
  ['D4', 2], ['G4', 2],
  ...A,
  ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
  ['C4', 4],
]
// One bass note per half bar (2 beats).
const BASS = 'C3 C3 C3 C3 C3 C3 C3 C3 F3 F3 C3 C3 G3 G3 G3 G3 C3 C3 C3 C3 C3 C3 C3 C3 F3 F3 C3 C3 G3 G3 C3 C3'.split(' ')
const BEAT = 0.36

export const BUILTIN_TITLE = 'Jingle Bells · 内置八音盒'

export class MusicPlayer {
  constructor() {
    this.ctx = null
    this.playing = false
    this.title = BUILTIN_TITLE
    this.file = null
    this.audioEl = null
    this.timer = null
    this.data = null
  }

  ensure() {
    if (this.ctx) return
    this.ctx = new (window.AudioContext || window.webkitAudioContext)()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.55
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 256
    this.master.connect(this.analyser)
    this.analyser.connect(this.ctx.destination)
    this.data = new Uint8Array(this.analyser.frequencyBinCount)
  }

  // A soft music-box bell: sine + a bright overtone with a quick decay.
  bell(freq, at, dur, gain = 0.22) {
    const { ctx } = this
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(gain, at + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, 0.25) * 1.6)
    g.connect(this.master)
    for (const [mult, type, level] of [[1, 'sine', 1], [2, 'triangle', 0.25], [4.01, 'sine', 0.08]]) {
      const o = ctx.createOscillator()
      const og = ctx.createGain()
      o.type = type
      o.frequency.value = freq * mult
      og.gain.value = level
      o.connect(og).connect(g)
      o.start(at)
      o.stop(at + Math.max(dur, 0.25) * 1.7)
    }
  }

  scheduleLoop() {
    const start = this.ctx.currentTime + 0.1
    let t = start
    for (const [n, beats] of MELODY) {
      this.bell(NOTE[n], t, beats * BEAT)
      t += beats * BEAT
    }
    BASS.forEach((n, i) => this.bell(NOTE[n], start + i * 2 * BEAT, 2 * BEAT, 0.12))
    const length = (t - start) * 1000
    this.timer = setTimeout(() => this.playing && !this.file && this.scheduleLoop(), length - 150)
  }

  async play() {
    this.ensure()
    await this.ctx.resume()
    if (this.playing) return
    this.playing = true
    if (this.file) {
      await this.audioEl.play()
    } else {
      this.master.gain.setValueAtTime(0.55, this.ctx.currentTime)
      this.scheduleLoop()
    }
  }

  pause() {
    this.playing = false
    clearTimeout(this.timer)
    if (this.audioEl) this.audioEl.pause()
    if (this.ctx && !this.file) {
      // Silence already-scheduled bell notes quickly.
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
    }
  }

  async useFile(file) {
    this.ensure()
    const wasPlaying = this.playing
    this.pause()
    if (!this.audioEl) {
      this.audioEl = new Audio()
      this.audioEl.loop = true
      this.ctx.createMediaElementSource(this.audioEl).connect(this.master)
    }
    if (this.audioEl.src) URL.revokeObjectURL(this.audioEl.src)
    this.audioEl.src = URL.createObjectURL(file)
    this.file = file
    this.title = file.name.replace(/\.[^.]+$/, '') || '未知曲目'
    this.master.gain.setValueAtTime(0.9, this.ctx.currentTime)
    await this.play()
  }

  async useBuiltin() {
    const wasPlaying = this.playing
    this.pause()
    if (this.audioEl) this.audioEl.removeAttribute('src')
    this.file = null
    this.title = BUILTIN_TITLE
    if (wasPlaying) await this.play()
  }

  // Low-frequency loudness, smoothed by the caller.
  energy() {
    if (!this.analyser || !this.playing) return 0
    this.analyser.getByteFrequencyData(this.data)
    let sum = 0
    for (let i = 0; i < 24; i++) sum += this.data[i]
    return Math.min(1, sum / (24 * 180))
  }
}
