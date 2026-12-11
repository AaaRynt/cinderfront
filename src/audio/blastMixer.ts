import type { BlastSound } from './blastEvents'
import type { BlastArrival } from './propagation'

import { createBlastLibrary, soundSeed } from './blastRecipes'

export const BLAST_VOICE_LIMIT = 4
const STOP_FADE = 0.025
const START_LEAD = 0.006

interface Voice {
  source: AudioBufferSourceNode
  filter: BiquadFilterNode
  envelope: GainNode
  panner: StereoPannerNode
  arrival: BlastArrival
  startAt: number
}

function rank(a: BlastArrival, b: BlastArrival) {
  const priority = b.event.salience - a.event.salience || b.gain - a.gain || a.time - b.time
  return priority || (a.event.id === b.event.id ? 0 : a.event.id < b.event.id ? -1 : 1)
}

function ramp(param: AudioParam, value: number, now: number, duration: number) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now)
  else {
    const current = param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(current, now)
  }
  param.linearRampToValueAtTime(value, now + duration)
}

// Unity gain through ordinary peaks. Softly bound the exceptional full sum
// before it reaches the output, independently of the compressor envelope.
function peakGuard() {
  return Float32Array.from({ length: 1025 }, (_, i) => {
    const x = i / 512 - 1
    const u = Math.max(0, (Math.abs(x) - 0.78) / 0.22)
    return Math.sign(x) * (Math.min(Math.abs(x), 0.78) + 0.18 * u * (2 - u))
  })
}

export class BlastMixer {
  private readonly context: AudioContext
  private readonly library: ReturnType<typeof createBlastLibrary>
  private readonly compressor: DynamicsCompressorNode
  private readonly guard: WaveShaperNode
  private readonly master: GainNode
  private readonly current = new Set<Voice>()
  private readonly releasing = new Set<Voice>()
  private releaseUntil = 0

  constructor(context: AudioContext) {
    this.context = context
    this.library = createBlastLibrary(context)
    this.compressor = context.createDynamicsCompressor()
    this.compressor.threshold.value = -14
    this.compressor.knee.value = 10
    this.compressor.ratio.value = 5
    this.compressor.attack.value = 0.004
    this.compressor.release.value = 0.22
    this.guard = context.createWaveShaper()
    this.guard.curve = peakGuard()
    this.master = context.createGain()
    this.master.gain.value = 0
    this.compressor.connect(this.guard).connect(this.master).connect(context.destination)
  }

  connectSoundscape(input: AudioNode) {
    input.connect(this.compressor)
  }

  volume(level: number) {
    ramp(this.master.gain, level * 0.84, this.context.currentTime, 0.045)
  }

  play(arrivals: BlastArrival[]): BlastSound[] {
    const started: BlastSound[] = []
    for (const arrival of arrivals.sort(rank)) {
      if (this.current.size >= BLAST_VOICE_LIMIT) {
        const victim = [...this.current].sort((a, b) => rank(b.arrival, a.arrival))[0]!
        if (rank(arrival, victim.arrival) >= 0) continue
        this.release(victim, 0.014)
      }
      const variants = this.library.get(arrival.event.family)!
      const source = this.context.createBufferSource()
      source.buffer = variants[soundSeed(arrival.event.id) % variants.length]!
      const filter = this.context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = arrival.cutoff
      filter.Q.value = -2.5
      const envelope = this.context.createGain()
      envelope.gain.value = (0.48 + 0.48 * arrival.event.salience) * arrival.gain
      const panner = this.context.createStereoPanner()
      panner.pan.value = arrival.pan
      source.connect(filter).connect(envelope).connect(panner).connect(this.compressor)
      const startAt = Math.max(this.releaseUntil, this.context.currentTime + START_LEAD)
      const voice = { source, filter, envelope, panner, arrival, startAt }
      source.onended = () => this.remove(voice)
      this.current.add(voice)
      source.start(startAt)
      started.push(arrival.event)
    }
    return started
  }

  silence() {
    for (const voice of this.current) this.release(voice, STOP_FADE)
    if (this.context.state !== 'running') {
      for (const voice of this.releasing) this.remove(voice)
      this.releaseUntil = 0
    }
  }

  private release(voice: Voice, fade: number) {
    this.current.delete(voice)
    const now = this.context.currentTime
    if (voice.startAt > now || this.context.state !== 'running') {
      voice.source.stop(now)
      this.remove(voice)
      return
    }
    const stopAt = now + fade
    ramp(voice.envelope.gain, 0, now, fade)
    voice.source.stop(stopAt)
    this.releaseUntil = Math.max(this.releaseUntil, stopAt)
    // Replacements are scheduled after the release boundary. Retention stays
    // bounded even if the browser delays dispatching its `ended` callbacks.
    if (this.releasing.size >= BLAST_VOICE_LIMIT) this.remove(this.releasing.values().next().value!)
    this.releasing.add(voice)
  }

  private remove(voice: Voice) {
    this.current.delete(voice)
    this.releasing.delete(voice)
    voice.source.onended = null
    voice.source.disconnect()
    voice.filter.disconnect()
    voice.envelope.disconnect()
    voice.panner.disconnect()
  }

  dispose() {
    for (const voice of this.current) {
      voice.source.stop(this.context.currentTime)
      this.remove(voice)
    }
    for (const voice of this.releasing) this.remove(voice)
    this.compressor.disconnect()
    this.guard.disconnect()
    this.master.disconnect()
    this.library.clear()
  }
}
