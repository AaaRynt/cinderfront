import { afterEach, describe, expect, it, vi } from 'vitest'

import { AMMUNITION_EFFECT_POSITIONS } from '@/scene/effects/stage3/effectAnchors'
import { resolveStage4AFuelEventPosition, STAGE4A_FUEL_ESCALATION_SCHEDULE } from '@/scene/effects/stage4a/fuelDisasterMath'
import { getTerrainHeight } from '@/scene/world/stage2/terrainModel'
import { AMMUNITION_COOKOFF_SCHEDULE } from '@/simulation/stage3'
import { SIMULATION_EVENTS } from '@/simulation/timeline'

import type { BlastSound, SoundPoint } from './blastEvents'
import type { BlastArrival, ListenerSample } from './propagation'

import { BLAST_SOUNDS } from './blastEvents'
import { BLAST_VOICE_LIMIT, BlastMixer } from './blastMixer'
import { BLAST_SAMPLE_RATE, BLAST_RECIPES } from './blastRecipes'
import { LOOP_RECIPES } from './loopRecipes'
import { ArrivalTracker, crossWave, spatialMix, SOUND_SPEED } from './propagation'
import { ViewerAudio } from './viewerAudio'

const sample = (time: number, position: SoundPoint = [343, 0, 0], cameraRequest = 0): ListenerSample => ({ time, position, right: [1, 0, 0], cameraRequest })
const impact: BlastSound = { id: 'test-impact', atSeconds: 2, position: [0, 0, 0], family: 'ground', salience: 0.7 }

describe('authored blast sounds', () => {
  it('joins duplicate representations and keeps every mounted fuel and cook-off impulse', () => {
    expect(SIMULATION_EVENTS).toHaveLength(51)
    expect(BLAST_SOUNDS).toHaveLength(36)
    expect(new Set(BLAST_SOUNDS.map((sound) => sound.id)).size).toBe(BLAST_SOUNDS.length)
    for (const descriptor of STAGE4A_FUEL_ESCALATION_SCHEDULE) {
      const sounds = BLAST_SOUNDS.filter((sound) => sound.atSeconds === descriptor.atSeconds)
      expect(sounds).toHaveLength(1)
      expect(sounds[0]!.position).toEqual(resolveStage4AFuelEventPosition(descriptor, getTerrainHeight))
    }
    expect(BLAST_SOUNDS.filter((sound) => sound.family === 'cookoff').map((sound) => sound.atSeconds)).toEqual([...AMMUNITION_COOKOFF_SCHEDULE.map((pulse) => pulse.atSeconds), 136.2, 143.7, 156.4])
    expect(BLAST_SOUNDS.find((sound) => sound.atSeconds === 132)?.position).toEqual(AMMUNITION_EFFECT_POSITIONS[3])
    expect(BLAST_SOUNDS.map((sound) => sound.atSeconds)).toEqual(BLAST_SOUNDS.map((sound) => sound.atSeconds).sort((a, b) => a - b))
  })
})

describe('observation-clock arrivals', () => {
  it('measures 3D distance, stereo direction, tone loss and a fixed range cutoff', () => {
    const distances = [100, 343, 1000]
    const mixes = distances.map((distance) => {
      const pose = [distance * 0.6, distance * 0.8, 0] as const
      const crossing = crossWave(impact, sample(2.05, pose), sample(5, pose))!
      expect(crossing.time).toBeCloseTo(2 + distance / SOUND_SPEED, 6)
      expect(crossing.distance).toBeCloseTo(distance, 8)
      expect(crossing.pan).toBeCloseTo(-0.6 * 0.86)
      return crossing
    })
    expect(mixes[0]!.gain).toBeGreaterThan(mixes[1]!.gain)
    expect(mixes[1]!.gain).toBeGreaterThan(mixes[2]!.gain)
    expect(mixes[0]!.cutoff).toBeGreaterThan(mixes[2]!.cutoff)
    expect(spatialMix(impact.position, { ...sample(3), right: [-1, 0, 0] }).pan).toBeGreaterThan(0.8)
    expect(crossWave(impact, sample(35, [12001, 0, 0]), sample(40, [12001, 0, 0]))).toBeUndefined()
  })

  it('finds the first moving crossing between two samples outside the front', () => {
    const wave = { ...impact, atSeconds: 0 }
    const crossing = crossWave(wave, sample(1, [500, 0, 0]), sample(1.2, [-500, 0, 0]))!
    expect(crossing.time).toBeCloseTo(1 + (500 - 343) / (5000 + 343), 7)
    expect(crossWave(wave, sample(1, [200, 0, 0]), sample(1.2, [350, 0, 0]))).toBeUndefined()
    expect(crossWave(wave, sample(-0.1, [0, 0, 0]), sample(0, [0, 0, 0]))?.time).toBe(0)
  })

  it.each([0.5, 1, 2])('crosses an authored wave after the scripted endpoint at %s×', (speed) => {
    const wave = { ...impact, atSeconds: 158 }
    const tracker = new ArrivalTracker([wave])
    const pose = [8232, 0, 0] as const
    const arrivals: BlastArrival[] = []
    for (let i = 0; i < Math.ceil(4 / (speed / 30)); i++) {
      for (const hit of tracker.sample(sample(180 + (i / 30) * speed, pose), true)) {
        tracker.markDelivered(hit.event)
        arrivals.push(hit)
      }
    }
    expect(arrivals).toHaveLength(1)
    expect(arrivals[0]!.time).toBeCloseTo(182, 7)
  })

  it('drops jumps and missed fronts, retains pending waves and replays only on a new pass', () => {
    const tracker = new ArrivalTracker([impact])
    expect(tracker.sample(sample(2.5), false)).toEqual([])
    expect(tracker.sample(sample(2.5), true)).toEqual([])
    expect(tracker.sample(sample(2.8, [100, 0, 0], 1), true)).toEqual([])
    expect(tracker.sample(sample(2.85, [100, 0, 0], 1), true)).toEqual([])
    expect(tracker.sample(sample(2.88, [343, 0, 0], 2), false)).toEqual([])
    expect(tracker.sample(sample(3.03, [343, 0, 0], 2), true)[0]?.event).toBe(impact)
    tracker.markDelivered(impact)
    tracker.jump(false)
    tracker.sample(sample(3.25, [686, 0, 0], 3), true)
    expect(tracker.sample(sample(4.05, [686, 0, 0], 3), true)).toEqual([])
    tracker.jump(true)
    tracker.sample(sample(2.5), true)
    expect(tracker.sample(sample(3.03), true)).toHaveLength(1)
  })

  it('keeps future waves eligible through pause and mute without queuing missed attacks', () => {
    const tracker = new ArrivalTracker([impact])
    tracker.sample(sample(2.2), true)
    tracker.sample(sample(2.7), false)
    expect(tracker.sample(sample(2.9), true)).toEqual([])
    expect(tracker.sample(sample(3.1), true)).toHaveLength(1)
    tracker.jump(true)
    tracker.sample(sample(2.1), false)
    expect(tracker.sample(sample(3.04), false)).toEqual([])
    expect(tracker.sample(sample(3.3), true)).toEqual([])
    tracker.jump(false)
    tracker.sample(sample(3.4, [50, 0, 0]), false)
    expect(tracker.sample(sample(3.5, [50, 0, 0]), true)).toEqual([])
  })
})

class TestParam {
  value = 0
  cancelAndHoldAtTime() {}
  linearRampToValueAtTime(value: number) {
    this.value = value
  }
}

class TestNode {
  disconnected = false
  readonly gain = new TestParam()
  readonly frequency = new TestParam()
  readonly Q = new TestParam()
  readonly pan = new TestParam()
  readonly threshold = new TestParam()
  readonly knee = new TestParam()
  readonly ratio = new TestParam()
  readonly attack = new TestParam()
  readonly release = new TestParam()
  connect(node: TestNode) {
    return node
  }
  disconnect() {
    this.disconnected = true
  }
}

class TestSource extends TestNode {
  buffer?: { duration: number }
  onended: (() => void) | null = null
  started = Infinity
  stopped = Infinity
  start(at: number) {
    this.started = at
  }
  stop(at: number) {
    this.stopped = at
  }
}

class TestContext extends EventTarget {
  static readonly instances: TestContext[] = []
  readonly nodes: TestNode[] = []
  readonly buffers: Float32Array[] = []
  readonly sources: TestSource[] = []
  readonly destination = new TestNode()
  state = 'suspended'
  currentTime = 0

  constructor() {
    super()
    TestContext.instances.push(this)
  }
  createBuffer(channels: number, samples: number, sampleRate: number) {
    expect(sampleRate).toBe(BLAST_SAMPLE_RATE)
    const data = Array.from({ length: channels }, () => new Float32Array(samples))
    this.buffers.push(data[0]!)
    return { duration: samples / sampleRate, getChannelData: (channel: number) => data[channel] }
  }
  createGain() {
    const node = new TestNode()
    this.nodes.push(node)
    return node
  }
  createDynamicsCompressor = this.createGain
  createWaveShaper = this.createGain
  createStereoPanner = this.createGain
  createBiquadFilter = this.createGain
  createBufferSource() {
    const node = new TestSource()
    this.nodes.push(node)
    this.sources.push(node)
    return node
  }
  async resume() {
    this.state = 'running'
    this.dispatchEvent(new Event('statechange'))
  }
  async close() {
    this.state = 'closed'
  }
  interrupt() {
    this.state = 'suspended'
    this.dispatchEvent(new Event('statechange'))
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  TestContext.instances.length = 0
})

describe('browser audio ownership', () => {
  it('bounds voices, protects a high-salience transient and releases every graph edge', async () => {
    const context = new TestContext()
    await context.resume()
    const mixer = new BlastMixer(context as unknown as AudioContext)
    const sound = (id: string, salience: number): BlastArrival => ({ event: { ...impact, id, salience }, time: 3, distance: 343, gain: 0.4, pan: 0.1, cutoff: 3800 })
    expect(mixer.play([sound('weak', 0.1), sound('one', 0.6), sound('two', 0.5), sound('three', 0.4), sound('four', 0.3)]).map(({ id }) => id)).toEqual(['one', 'two', 'three', 'four'])
    expect(context.sources).toHaveLength(BLAST_VOICE_LIMIT)
    context.currentTime = 0.2
    expect(mixer.play([sound('major', 1)]).map(({ id }) => id)).toEqual(['major'])
    const victim = context.sources[3]!
    const replacement = context.sources.at(-1)!
    expect(replacement.started).toBeGreaterThanOrEqual(victim.stopped)
    victim.onended?.()
    expect(victim.disconnected).toBe(true)
    mixer.silence()
    mixer.dispose()
    expect(context.nodes.every((node) => node.disconnected)).toBe(true)
  })

  it('allocates on activation, reuses the library after mute and suspension, and closes on teardown', async () => {
    vi.stubGlobal('AudioContext', TestContext)
    const audio = new ViewerAudio()
    expect(audio.getSettings().status).toBe('off')
    expect(TestContext.instances).toHaveLength(0)
    await audio.toggle()
    expect(audio.getSettings().status).toBe('enabled')
    const context = TestContext.instances[0]!
    const count = Object.values(BLAST_RECIPES).reduce((sum, recipe) => sum + recipe.variants, 0) + Object.keys(LOOP_RECIPES).length
    expect(context.buffers).toHaveLength(count)
    await audio.toggle()
    expect(audio.getSettings().status).toBe('muted')
    await audio.toggle()
    context.interrupt()
    expect(audio.getSettings().status).toBe('suspended')
    await audio.toggle()
    expect(audio.getSettings().status).toBe('enabled')
    expect(TestContext.instances).toHaveLength(1)
    expect(context.buffers).toHaveLength(count)
    audio.dispose()
    expect(context.state).toBe('closed')
    expect(context.nodes.every((node) => node.disconnected)).toBe(true)
  })

  it('reports a failed activation and supports retry', async () => {
    vi.stubGlobal('AudioContext', undefined)
    const audio = new ViewerAudio()
    await audio.toggle()
    expect(audio.getSettings().status).toBe('unavailable')
    vi.stubGlobal('AudioContext', TestContext)
    await audio.toggle()
    expect(audio.getSettings().status).toBe('enabled')
    audio.dispose()
  })
})
