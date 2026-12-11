import type { RuntimeWorldState } from '@/simulation/runtime'

import type { LoopTarget } from './loopTargets'
import type { ListenerPose } from './propagation'

import { soundSeed } from './blastRecipes'
import { environmentTargets } from './environmentTargets'
import { createLoopLibrary } from './loopRecipes'
import { machineTargets } from './machineTargets'

export const ENVIRONMENT_VOICE_LIMIT = 5
export const MACHINE_VOICE_LIMIT = 6
const RELEASE_LIMIT = ENVIRONMENT_VOICE_LIMIT + MACHINE_VOICE_LIMIT
const FIRE_LIMIT = 2
const CUT_FADE = 0.078
const STOP_FADE = 0.045
const START_LEAD = 0.006
const PARAM_TAU = 0.042

function rank(a: LoopTarget, b: LoopTarget) {
  return b.priority - a.priority || (a.id === b.id ? 0 : a.id < b.id ? -1 : 1)
}

export function selectLoops(world: RuntimeWorldState, pose: ListenerPose) {
  const audible = ({ priority }: LoopTarget) => priority > 0.0016
  const environment = environmentTargets(world, pose).filter(audible).sort(rank)
  let fires = 0
  const beds = environment.filter(({ id }) => !id.startsWith('fire:') || ++fires <= FIRE_LIMIT).slice(0, ENVIRONMENT_VOICE_LIMIT)
  return [...beds, ...machineTargets(world, pose).filter(audible).sort(rank).slice(0, MACHINE_VOICE_LIMIT)]
}

/** A cold start is reproducible at the same observation and target rate.
 * Between starts, the browser integrates actual source rate on its own clock. */
export function loopOffset(id: string, duration: number, time: number, rate: number) {
  const seed = soundSeed(id) / 0x1_0000_0000
  return (seed * duration + (time % (duration / rate)) * rate) % duration
}

interface Smoother {
  param: AudioParam
  from: number
  to: number
  at: number
}

function parameter(param: AudioParam, value: number, now: number): Smoother {
  param.value = value
  return { param, from: value, to: value, at: now }
}

function update(control: Smoother, value: number, now: number) {
  if (value === control.to) return
  control.from = control.to + (control.from - control.to) * Math.exp((control.at - now) / PARAM_TAU)
  control.to = value
  control.at = now
  // Rebase the analytic curve so a long observation retains two events per
  // parameter even if the browser keeps past automation on the timeline.
  control.param.cancelScheduledValues(0)
  control.param.setValueAtTime(control.from, now)
  control.param.setTargetAtTime(value, now, PARAM_TAU)
}

function fade(param: AudioParam, value: number, now: number, span: number) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now)
  else {
    const from = param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(from, now)
  }
  param.linearRampToValueAtTime(value, now + span)
}

interface Layer {
  source: AudioBufferSourceNode
  filter: BiquadFilterNode
  gain: GainNode
  level: Smoother
  cutoff: Smoother
  rate: Smoother
}

interface Voice {
  envelope: GainNode
  panner: StereoPannerNode
  pan: Smoother
  layers: Layer[]
  startAt: number
}

interface Release {
  voice: Voice
  end: number
}

export class LoopMixer {
  readonly input: GainNode
  private readonly context: AudioContext
  private readonly library: ReturnType<typeof createLoopLibrary>
  private readonly active = new Map<string, Voice>()
  private readonly releasing = new Map<string, Release>()
  private timer?: ReturnType<typeof setTimeout>
  private restartAfter = 0

  constructor(context: AudioContext) {
    this.context = context
    this.library = createLoopLibrary(context)
    this.input = context.createGain()
  }

  reconcile(targets: readonly LoopTarget[], time: number) {
    const now = this.context.currentTime
    this.collect()
    if (now < this.restartAfter) return
    const next = new Set(targets.map(({ id }) => id))
    for (const [id, voice] of this.active) if (!next.has(id)) this.retire(id, voice, now, CUT_FADE)
    for (const target of targets) {
      const old = this.releasing.get(target.id)
      if (old) {
        this.releasing.delete(target.id)
        this.active.set(target.id, old.voice)
        fade(old.voice.envelope.gain, 1, now, CUT_FADE)
      }
      const voice = this.active.get(target.id)
      if (!voice) this.active.set(target.id, this.start(target, time, now))
      else {
        update(voice.pan, target.pan, now)
        for (const [index, layer] of voice.layers.entries()) {
          const settings = target.layers[index]!
          update(layer.level, settings.gain, now)
          update(layer.cutoff, settings.cutoff, now)
          update(layer.rate, settings.rate, now)
        }
      }
    }
    this.scheduleCleanup()
  }

  silence() {
    const now = this.context.currentTime
    if (this.context.state !== 'running') {
      this.reset()
      return
    }
    for (const [id, voice] of this.active) this.retire(id, voice, now, STOP_FADE)
    this.restartAfter = Math.max(now, ...Array.from(this.releasing.values(), ({ end }) => end))
    this.scheduleCleanup()
  }

  private start(target: LoopTarget, time: number, now: number): Voice {
    const envelope = this.context.createGain()
    const panner = this.context.createStereoPanner()
    const pan = parameter(panner.pan, target.pan, now)
    envelope.gain.value = 0
    envelope.connect(panner).connect(this.input)
    const startAt = now + START_LEAD
    envelope.gain.setValueAtTime(0, startAt)
    envelope.gain.linearRampToValueAtTime(1, startAt + CUT_FADE)
    const layers = target.layers.map((settings) => {
      const source = this.context.createBufferSource()
      const buffer = this.library.get(settings.clip)!
      source.buffer = buffer
      source.loop = true
      const rate = parameter(source.playbackRate, settings.rate, now)
      const filter = this.context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = -3
      const cutoff = parameter(filter.frequency, settings.cutoff, now)
      const gain = this.context.createGain()
      const level = parameter(gain.gain, settings.gain, now)
      source.connect(filter).connect(gain).connect(envelope)
      source.start(startAt, loopOffset(`${target.id}:${settings.clip}`, buffer.duration, time, settings.rate))
      return { source, filter, gain, level, cutoff, rate }
    })
    return { envelope, panner, pan, layers, startAt }
  }

  private retire(id: string, voice: Voice, now: number, span: number) {
    this.active.delete(id)
    if (voice.startAt > now) {
      this.remove(voice)
      return
    }
    if (this.releasing.size >= RELEASE_LIMIT) {
      const oldest = this.releasing.entries().next().value!
      this.releasing.delete(oldest[0])
      this.remove(oldest[1].voice)
    }
    fade(voice.envelope.gain, 0, now, span)
    this.releasing.set(id, { voice, end: now + span })
  }

  private collect() {
    const now = this.context.currentTime
    for (const [id, release] of this.releasing) {
      if (release.end > now) continue
      this.releasing.delete(id)
      this.remove(release.voice)
    }
  }

  private scheduleCleanup() {
    if (this.timer !== undefined || this.releasing.size === 0) return
    const end = Math.min(...Array.from(this.releasing.values(), (release) => release.end))
    this.timer = setTimeout(
      () => {
        this.timer = undefined
        if (this.context.state !== 'running') this.reset()
        else {
          this.collect()
          this.scheduleCleanup()
        }
      },
      Math.max(5, Math.ceil((end - this.context.currentTime) * 1000)),
    )
  }

  private remove(voice: Voice) {
    for (const layer of voice.layers) {
      layer.source.stop()
      layer.source.disconnect()
      layer.filter.disconnect()
      layer.gain.disconnect()
    }
    voice.envelope.disconnect()
    voice.panner.disconnect()
  }

  private reset() {
    clearTimeout(this.timer)
    this.timer = undefined
    this.restartAfter = 0
    for (const voice of this.active.values()) this.remove(voice)
    for (const { voice } of this.releasing.values()) this.remove(voice)
    this.active.clear()
    this.releasing.clear()
  }

  dispose() {
    this.reset()
    this.input.disconnect()
    this.library.clear()
  }
}
