import { soundSeed } from './blastRecipes'

export const LOOP_SAMPLE_RATE = 24_000

interface LoopRecipe {
  seconds: number
  floorHz: number
  bodyHz: number
  edgeHz: number
  body: number
  air: number
  tones?: readonly [frequency: number, level: number][]
  flutter: number
  grain?: number
  wide?: boolean
}

// Filtered noise supplies water, air and rolling textures. The mechanical
// recipes add rotor or cylinder harmonics with slow variations in amplitude.
export const LOOP_RECIPES = {
  sea: { seconds: 11.7, floorHz: 42, bodyHz: 240, edgeHz: 950, body: 2.1, air: 0.19, flutter: 0.31, wide: true },
  harbor: { seconds: 8.35, floorHz: 130, bodyHz: 690, edgeHz: 2200, body: 1.2, air: 0.41, flutter: 0.47, grain: 2.1 },
  'surf-body': { seconds: 6.7, floorHz: 65, bodyHz: 370, edgeHz: 1200, body: 1.75, air: 0.21, flutter: 0.19 },
  'surf-foam': { seconds: 7.25, floorHz: 340, bodyHz: 1450, edgeHz: 5350, body: 0.9, air: 0.61, flutter: 0.23, grain: 4.8 },
  creek: {
    seconds: 10.15,
    floorHz: 320,
    bodyHz: 1000,
    edgeHz: 3750,
    body: 0.6,
    air: 0.82,
    tones: [
      [690, 0.012],
      [997, 0.011],
      [1477, 0.008],
    ],
    flutter: 0.24,
    grain: 12,
  },
  wind: { seconds: 13.1, floorHz: 52, bodyHz: 265, edgeHz: 1640, body: 1.6, air: 0.25, flutter: 0.41, wide: true },
  fire: { seconds: 8.8, floorHz: 240, bodyHz: 820, edgeHz: 4820, body: 0.31, air: 0.1, flutter: 0.17, grain: 8.5 },
  ship: {
    seconds: 4.15,
    floorHz: 38,
    bodyHz: 170,
    edgeHz: 510,
    body: 0.84,
    air: 0.09,
    tones: [
      [45, 0.15],
      [91, 0.12],
      [136, 0.045],
      [188, 0.026],
    ],
    flutter: 0.11,
  },
  lift: {
    seconds: 4.3,
    floorHz: 100,
    bodyHz: 500,
    edgeHz: 1850,
    body: 0.94,
    air: 0.34,
    tones: [
      [134, 0.084],
      [268, 0.13],
      [401, 0.057],
      [670, 0.025],
    ],
    flutter: 0.12,
  },
  jet: {
    seconds: 6.35,
    floorHz: 55,
    bodyHz: 415,
    edgeHz: 2770,
    body: 1.22,
    air: 0.39,
    tones: [
      [75, 0.047],
      [152, 0.028],
    ],
    flutter: 0.19,
  },
  diesel: {
    seconds: 4.6,
    floorHz: 45,
    bodyHz: 375,
    edgeHz: 1350,
    body: 0.95,
    air: 0.12,
    tones: [
      [49, 0.155],
      [98, 0.11],
      [147, 0.084],
      [249, 0.03],
    ],
    flutter: 0.16,
  },
  tire: { seconds: 5.8, floorHz: 120, bodyHz: 600, edgeHz: 3400, body: 1.18, air: 0.45, flutter: 0.16, grain: 13 },
  steel: {
    seconds: 3.65,
    floorHz: 240,
    bodyHz: 1180,
    edgeHz: 3940,
    body: 0.41,
    air: 0.21,
    tones: [
      [431, 0.02],
      [697, 0.02],
    ],
    flutter: 0.16,
    grain: 12,
  },
  'craft-fan': {
    seconds: 4.72,
    floorHz: 79,
    bodyHz: 340,
    edgeHz: 1300,
    body: 0.86,
    air: 0.25,
    tones: [
      [82, 0.1],
      [164, 0.15],
      [246, 0.075],
      [326, 0.052],
      [337, 0.044],
    ],
    flutter: 0.13,
  },
  cushion: { seconds: 5.95, floorHz: 180, bodyHz: 750, edgeHz: 3900, body: 1.08, air: 0.59, flutter: 0.25, grain: 3.2 },
  ramp: {
    seconds: 2.75,
    floorHz: 120,
    bodyHz: 510,
    edgeHz: 2480,
    body: 0.38,
    air: 0.17,
    tones: [
      [118, 0.11],
      [231, 0.1],
      [357, 0.038],
    ],
    flutter: 0.18,
    grain: 5,
  },
  contact: {
    seconds: 1.94,
    floorHz: 92,
    bodyHz: 370,
    edgeHz: 1760,
    body: 0.9,
    air: 0.17,
    tones: [
      [91, 0.11],
      [187, 0.082],
      [316, 0.029],
    ],
    flutter: 0.24,
    grain: 5,
  },
} as const satisfies Record<string, LoopRecipe>

export type LoopClip = keyof typeof LOOP_RECIPES

const TAU = Math.PI * 2
const filter = (hz: number) => 1 - Math.exp((-TAU * hz) / LOOP_SAMPLE_RATE)

function fillLoop(data: Float32Array, clip: LoopClip, recipe: LoopRecipe) {
  const overlap = Math.round(LOOP_SAMPLE_RATE * 0.16)
  const tail = new Float32Array(overlap)
  let seed = soundSeed('ash-harbor-loop:' + clip)
  const random = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 0x1_0000_0000
  }
  const tones = (recipe.tones ?? []).map(([hz, level]) => ({ cycles: Math.round((hz * data.length) / LOOP_SAMPLE_RATE), level, phase: TAU * random() }))
  const offset = TAU * random()
  const filters = [filter(recipe.floorHz), filter(recipe.bodyHz), filter(recipe.edgeHz)] as const
  const decay = Math.exp(-1 / (0.012 * LOOP_SAMPLE_RATE))
  const grainRate = (recipe.grain ?? 0) / LOOP_SAMPLE_RATE
  let floor = 0
  let body = 0
  let edge = 0
  let grains = 0
  for (let i = -overlap; i < data.length + overlap; i++) {
    const randomSample = random()
    const white = random() * 2 - 1
    floor += (white - floor) * filters[0]
    body += (white - body) * filters[1]
    edge += (white - edge) * filters[2]
    grains = grains * decay + (randomSample < grainRate ? 0.3 + 2.7 * random() ** 2 : 0)
    if (i < 0) continue
    const cycle = (i * TAU) / data.length
    const drift = Math.sin(cycle * 3 + offset)
    const flutter = 1 + recipe.flutter * (0.63 * Math.sin(cycle + offset) + 0.24 * drift + 0.13 * Math.sin(cycle * 7 - offset))
    let harmonic = 0
    for (const { cycles, level, phase } of tones) harmonic += Math.sin(cycle * cycles + phase + 0.18 * drift) * level
    const sample = flutter * ((body - floor) * recipe.body + (edge - body) * (recipe.air + grains) + harmonic)
    if (i < data.length) data[i] = sample
    else tail[i - data.length] = sample
  }
  // Continue the same filtered signal across the wrap and blend back into
  // its beginning where neither side has a discontinuity in the fade slope.
  for (let i = 0; i < overlap; i++) {
    const weight = (1 - Math.cos((Math.PI * i) / overlap)) / 2
    data[i] = tail[i]! * (1 - weight) + data[i]! * weight
  }
  const mean = data.reduce((sum, n) => sum + n, 0) / data.length
  let peak = 0
  let power = 0
  for (const sample of data) {
    peak = Math.max(peak, Math.abs(sample - mean))
    power += (sample - mean) ** 2
  }
  const gain = Math.min(0.2 / (Math.sqrt(power / data.length) || 1), 0.88 / (peak || 1))
  for (let i = 0; i < data.length; i++) data[i] = (data[i]! - mean) * gain
}

export function createLoopLibrary(context: AudioContext) {
  const buffers = new Map<LoopClip, AudioBuffer>()
  for (const clip of Object.keys(LOOP_RECIPES) as LoopClip[]) {
    const recipe: LoopRecipe = LOOP_RECIPES[clip]
    const buffer = context.createBuffer(recipe.wide ? 2 : 1, Math.round(recipe.seconds * LOOP_SAMPLE_RATE), LOOP_SAMPLE_RATE)
    const left = buffer.getChannelData(0)
    fillLoop(left, clip, recipe)
    if (recipe.wide) {
      const right = buffer.getChannelData(1)
      for (let i = 0; i < buffer.length; i++) right[i] = 0.46 * left[i]! + 0.78 * left[(i + 271) % buffer.length]!
    }
    buffers.set(clip, buffer)
  }
  return buffers
}
