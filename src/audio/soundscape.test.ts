import { describe, expect, it, vi } from 'vitest'

import { SURF_PERIOD_SECONDS } from '@/scene/world/stage8b/motionClock'
import { eastSurfXZ, sampleSurf } from '@/scene/world/stage8b/surf'
import { CREEK_CROSSING_Z, creekSection } from '@/scene/world/stage10a/coastalCreek'
import { LCAC_APPROACHES } from '@/simulation/landingCraftPaths'
import { deriveRuntimeWorldState } from '@/simulation/runtime'

import type { SoundPoint } from './blastEvents'
import type { LoopTarget } from './loopTargets'

import { environmentTargets } from './environmentTargets'
import { ENVIRONMENT_VOICE_LIMIT, loopOffset, LoopMixer, MACHINE_VOICE_LIMIT, selectLoops } from './loopMixer'
import { createLoopLibrary, LOOP_RECIPES } from './loopRecipes'
import { loopLayer, loopTarget } from './loopTargets'
import { lavContact, machineTargets } from './machineTargets'

const ears = (position: SoundPoint, right: SoundPoint = [1, 0, 0]) => ({ position, right })
const gain = (targets: LoopTarget[], id: string, clip?: string) => targets.find((t) => t.id === id)?.layers.find((l) => !clip || l.clip === clip)?.gain ?? 0
const at = ({ x, y, z }: { x: number; y: number; z: number }) => ears([x, y + 14, z - 22])

describe('scene sound targets', () => {
  it('resolves sea, quays, cover and the elevated creek from the listener position', () => {
    const world = deriveRuntimeWorldState(1)
    const sea = environmentTargets(world, ears([-4750, 33, -3020]))
    const berth = environmentTargets(world, ears([-4000, 22, 3730]))
    const yard = environmentTargets(world, ears([-3054, 29, 4349]))
    const ridge = environmentTargets(world, ears([3550, 255, 4100]))
    const section = creekSection(CREEK_CROSSING_Z)
    const crossing = environmentTargets(world, ears([section.x + 4, section.water + 8, section.z]))
    const road = environmentTargets(world, ears([section.x + 150, 42, section.z]))
    expect(gain(sea, 'open-water')).toBeGreaterThan(gain(berth, 'open-water') * 2)
    expect(gain(yard, 'open-water')).toBeLessThan(gain(sea, 'open-water') * 0.1)
    expect(gain(berth, 'harbor-edge-1')).toBeGreaterThan(gain(yard, 'harbor-edge-1') * 4)
    expect(gain(ridge, 'wind')).toBeGreaterThan(gain(yard, 'wind') * 3)
    expect(gain(crossing, 'west-bluff-creek')).toBeGreaterThan(gain(road, 'west-bluff-creek') * 20)
    expect(crossing.find((t) => t.id === 'west-bluff-creek')!.pan).toBeLessThan(0)
  })

  it.each(['west', 'pocket', 'frontage'] as const)('shapes the %s break from the same surf phase as the image', (site) => {
    const [x, z] = eastSurfXZ(0.5, -7, site)
    const listener = ears([x, 5, z])
    const times = Array.from({ length: 20 }, (_, i) => (i * SURF_PERIOD_SECONDS) / 20)
    const findPhase = (value: number) => times.find((t) => Math.abs(sampleSurf(0.5, t, site).phase - value) < 0.029)!
    const listen = (phase: number) => environmentTargets(deriveRuntimeWorldState(findPhase(phase)), listener)
    const id = 'surf-' + site
    expect(gain(listen(0.44), id, 'surf-foam')).toBeGreaterThan(gain(listen(0.84), id, 'surf-foam') * 3)
    expect(gain(listen(0.84), id, 'surf-foam')).toBeGreaterThan(gain(listen(0.1), id, 'surf-foam'))
  })

  it('activates fire at the mounted ignition and keeps the quiet late fire localized', () => {
    const eye = ears([-545, 43, 2050])
    const heard = (time: number, pose = eye) => gain(selectLoops(deriveRuntimeWorldState(time), pose), 'fire:central-bund-hero-cascade')
    expect(heard(92.24)).toBe(0)
    expect(heard(93)).toBeGreaterThan(0.03)
    expect(heard(7200)).toBeGreaterThan(0)
    expect(heard(7200)).toBeLessThan(heard(93))
    expect(heard(7200, ears([-545, 43, 2600]))).toBe(0)
  })

  it.each(['attacker_f35_01', 'attacker_f35_02'] as const)('follows %s from fan lift to exhaust and out of range', (id) => {
    const launch = deriveRuntimeWorldState(0).aircraft[id].launchAtSeconds
    const moving = (age: number) => deriveRuntimeWorldState(launch + age)
    const near = (age: number) => machineTargets(moving(age), at(moving(age).aircraft[id].pose.position))
    expect(gain(near(-1), id, 'lift')).toBe(0)
    expect(gain(near(3), id, 'lift')).toBeGreaterThan(gain(near(3), id, 'jet'))
    expect(gain(near(12), id, 'lift')).toBe(0)
    expect(gain(near(12), id, 'jet')).toBeGreaterThan(0.08)
    expect(gain(machineTargets(moving(23), at(moving(0).aircraft[id].pose.position)), id)).toBe(0)
  })

  it('uses measured speed and acceleration while keeping rolling separate from a stationary vehicle', () => {
    const id = 'defender_support_fire_01' as const
    const over = (time: number, actor: 'defender_support_fire_01' | 'defender_support_fire_02' = id) => {
      const world = deriveRuntimeWorldState(time)
      return machineTargets(world, at(world.stage4b2c.convoy.vehicles[actor].pose.position)).find((t) => t.id === actor)!
    }
    const moving = over(53)
    const held = over(180)
    expect(gain([moving], id, 'tire')).toBeGreaterThan(0.04)
    expect(gain([held], id, 'tire')).toBe(0)
    expect(moving.layers[0]!.rate).toBeGreaterThan(held.layers[0]!.rate)
    expect(over(79).layers[0]!.rate).toBeGreaterThan(over(84).layers[0]!.rate)
    expect(over(175, 'defender_support_fire_02').layers[0]!.rate).toBeGreaterThan(over(177, 'defender_support_fire_02').layers[0]!.rate)
  })

  it.each([0, 1])('uses the moving ramp, actual supported touchdown, and matching wheel IDs on lane %i', (index) => {
    const route = LCAC_APPROACHES[index]!
    const world = deriveRuntimeWorldState(route.beachAtSeconds + 1.4)
    const craft = world.landing.crafts[world.landing.orderedCraftIds[index]!]!
    const eye = at(craft.mechanics.rampTipPosition)
    const targets = (time: number) => machineTargets(deriveRuntimeWorldState(time), eye)
    const ramp = craft.id + ':ramp'
    expect(gain(targets(route.beachAtSeconds - 0.2), ramp, 'ramp')).toBe(0)
    expect(gain(targets(world.timeSeconds), ramp, 'ramp')).toBeGreaterThan(0.07)
    expect(gain(targets(route.rampReadyAtSeconds - 0.1), ramp, 'contact')).toBe(0)
    expect(gain(targets(route.rampReadyAtSeconds + 0.13), ramp, 'contact')).toBeGreaterThan(0.07)
    expect(gain(targets(route.rampReadyAtSeconds + 1), ramp, 'contact')).toBe(0)
    const id = craft.payloadIds[0]!
    const deck = world.landing.payload[id]
    const ashoreWorld = deriveRuntimeWorldState(190)
    const ashore = ashoreWorld.landing.payload[id]
    expect(lavContact(deck.wheels)).toEqual({ deck: 1, ramp: 0, ground: 0 })
    expect(lavContact(ashore.wheels)).toEqual({ deck: 0, ramp: 0, ground: 1 })
    expect(gain(targets(world.timeSeconds), id, 'tire')).toBe(0)
    expect(gain(machineTargets(ashoreWorld, at(ashore.pose.position)), id, 'tire')).toBeGreaterThan(0.04)
    expect(machineTargets(ashoreWorld, at(ashore.pose.position)).filter((t) => t.id === id)).toHaveLength(1)
  })

  it('selects by the same world and camera on a seek and bounds each family of sources', () => {
    for (const [time, position] of [
      [10, [-4750, 34, -2900]],
      [55, [4397, 49, 210]],
      [110, [-545, 43, 2050]],
      [178, [5510, 12, -2930]],
    ] as const) {
      const world = deriveRuntimeWorldState(time)
      const pose = ears(position)
      const a = selectLoops(world, pose)
      deriveRuntimeWorldState(360)
      const b = selectLoops(deriveRuntimeWorldState(time), pose)
      const machines = new Set(machineTargets(world, pose).map(({ id }) => id))
      expect(b).toEqual(a)
      expect(a.filter(({ id }) => machines.has(id)).length).toBeLessThanOrEqual(MACHINE_VOICE_LIMIT)
      expect(a.filter(({ id }) => !machines.has(id)).length).toBeLessThanOrEqual(ENVIRONMENT_VOICE_LIMIT)
      expect(a.filter(({ id }) => id.startsWith('fire:')).length).toBeLessThanOrEqual(2)
    }
  })
})

const testParam = () => ({ value: 0, cancelScheduledValues: vi.fn(), cancelAndHoldAtTime: vi.fn(), setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() })
const testNode = () => ({ connect: (input: object) => input, disconnect: vi.fn(), gain: testParam(), frequency: testParam(), Q: testParam(), pan: testParam() })
const testSource = () => ({ ...testNode(), start: vi.fn(), stop: vi.fn(), playbackRate: testParam(), loop: false })

function fakeGraph() {
  const nodes: ReturnType<typeof testNode>[] = []
  const sources: ReturnType<typeof testSource>[] = []
  const buffers: Float32Array[][] = []
  function node() {
    const audioNode = testNode()
    nodes.push(audioNode)
    return audioNode
  }
  function source() {
    const audioSource = testSource()
    nodes.push(audioSource)
    sources.push(audioSource)
    return audioSource
  }
  const context = {
    currentTime: 0,
    state: 'running',
    createBuffer(channels: number, size: number, rate: number) {
      const data = Array.from({ length: channels }, () => new Float32Array(size))
      buffers.push(data)
      return { duration: size / rate, length: size, getChannelData: (channel: number) => data[channel] }
    },
    createBufferSource: source,
    createBiquadFilter: node,
    createGain: node,
    createStereoPanner: node,
  }
  return { context, audio: context as unknown as AudioContext, sources, nodes, buffers }
}

describe('continuous buffer ownership', () => {
  it('uses bounded seeded float PCM with smooth wraps and stereo sea and wind', () => {
    const fake = fakeGraph()
    const first = createLoopLibrary(fake.audio)
    const second = createLoopLibrary(fakeGraph().audio)
    expect(first.size).toBe(Object.keys(LOOP_RECIPES).length)
    expect(fake.buffers.filter((data) => data.length === 2)).toHaveLength(2)
    for (const [clip, buffer] of first) {
      const samples = buffer.getChannelData(0)
      const repeat = second.get(clip)!.getChannelData(0)
      expect(samples.every((sample, index) => sample === repeat[index])).toBe(true)
      const peakStep = samples.reduce((max, s, i) => (i > 0 ? Math.max(max, Math.abs(s - samples[i - 1]!)) : max), 0)
      expect(Math.abs(samples[0]! - samples.at(-1)!)).toBeLessThan(peakStep)
    }
  })

  it('crossfades source winners and empties active and releasing nodes on pause and teardown', () => {
    vi.useFakeTimers()
    const fake = fakeGraph()
    const mixer = new LoopMixer(fake.audio)
    const source = (id: string, level = 0.1) => loopTarget(id, 0.2, [loopLayer('diesel', level, 1800, 1.1)])
    try {
      mixer.reconcile([source('convoy')], 55)
      const [first] = fake.sources
      const [when, phase] = first!.start.mock.calls[0]!
      expect(phase).toBeCloseTo(loopOffset('convoy:diesel', LOOP_RECIPES.diesel.seconds, 55, 1.1))
      fake.context.currentTime = when + 0.2
      mixer.reconcile([source('lav')], 55.2)
      expect(first!.disconnect).not.toHaveBeenCalled()
      fake.context.currentTime += 0.012
      mixer.reconcile([source('convoy', 0.2)], 55.21)
      expect(first!.start).toHaveBeenCalledTimes(1)
      expect(fake.sources).toHaveLength(2)
      mixer.silence()
      mixer.reconcile([source('convoy')], 55)
      expect(fake.sources).toHaveLength(2)
      fake.context.currentTime += 0.12
      vi.runOnlyPendingTimers()
      expect(fake.sources.every((node) => node.disconnect.mock.calls.length === 1)).toBe(true)
      mixer.reconcile([source('convoy')], 55)
      expect(fake.sources.at(-1)!.start.mock.calls[0]![1]).toBe(phase)
      fake.context.state = 'suspended'
      mixer.silence()
      expect(fake.sources.every((node) => node.disconnect.mock.calls.length === 1)).toBe(true)
    } finally {
      mixer.dispose()
      vi.useRealTimers()
    }
    expect(fake.nodes.every((node) => node.disconnect.mock.calls.length === 1)).toBe(true)
  })
})
