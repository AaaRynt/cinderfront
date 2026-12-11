import type { SoundFamily } from './blastEvents'

export const BLAST_SAMPLE_RATE = 24_000

interface BlastRecipe {
  duration: number
  variants: number
  attack: { level: number; decay: number; colorHz: number }
  body: { colorHz: number; decay: number; roll: number }
  weight: { startHz: number; endHz: number; level: number; decay: number }
  tail: { metalHz: readonly number[]; metalLevel: number; decay: number; grit: number }
}

export const BLAST_RECIPES = {
  'fuel-cascade': { duration: 4.6, variants: 1, attack: { level: 0.58, decay: 0.065, colorHz: 3000 }, body: { colorHz: 630, decay: 1.03, roll: 0.48 }, weight: { startHz: 112, endHz: 39, level: 0.88, decay: 0.77 }, tail: { metalHz: [], metalLevel: 0, decay: 0.6, grit: 0.11 } },
  'fuel-burst': { duration: 1.7, variants: 2, attack: { level: 0.85, decay: 0.032, colorHz: 3650 }, body: { colorHz: 910, decay: 0.29, roll: 0.22 }, weight: { startHz: 147, endHz: 66, level: 0.51, decay: 0.21 }, tail: { metalHz: [], metalLevel: 0, decay: 0.27, grit: 0.18 } },
  'ammo-main': { duration: 2.55, variants: 1, attack: { level: 1.45, decay: 0.043, colorHz: 6500 }, body: { colorHz: 1850, decay: 0.33, roll: 0.26 }, weight: { startHz: 179, endHz: 61, level: 0.78, decay: 0.29 }, tail: { metalHz: [299, 587, 937], metalLevel: 0.12, decay: 0.44, grit: 0.47 } },
  cookoff: { duration: 0.92, variants: 2, attack: { level: 1.24, decay: 0.018, colorHz: 5900 }, body: { colorHz: 2060, decay: 0.12, roll: 0.07 }, weight: { startHz: 208, endHz: 90, level: 0.42, decay: 0.105 }, tail: { metalHz: [467, 976], metalLevel: 0.1, decay: 0.15, grit: 0.34 } },
  ship: { duration: 1.7, variants: 2, attack: { level: 0.96, decay: 0.03, colorHz: 5200 }, body: { colorHz: 1160, decay: 0.25, roll: 0.18 }, weight: { startHz: 138, endHz: 56, level: 0.61, decay: 0.21 }, tail: { metalHz: [212, 336, 536, 812], metalLevel: 0.33, decay: 0.36, grit: 0.18 } },
  ground: { duration: 1.26, variants: 2, attack: { level: 0.83, decay: 0.026, colorHz: 3800 }, body: { colorHz: 810, decay: 0.24, roll: 0.28 }, weight: { startHz: 126, endHz: 56, level: 0.7, decay: 0.18 }, tail: { metalHz: [], metalLevel: 0, decay: 0.19, grit: 0.34 } },
  armor: { duration: 1.27, variants: 2, attack: { level: 1.13, decay: 0.022, colorHz: 6450 }, body: { colorHz: 1550, decay: 0.2, roll: 0.11 }, weight: { startHz: 191, endHz: 74, level: 0.61, decay: 0.17 }, tail: { metalHz: [359, 711, 1261], metalLevel: 0.17, decay: 0.24, grit: 0.3 } },
} as const satisfies Record<SoundFamily, BlastRecipe>

const TAU = Math.PI * 2
const FILM_PEAK = 0.86

export function soundSeed(id: string) {
  let hash = 0x811c9dc5
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193)
  return hash >>> 0
}

/** Fills the final mono buffer directly. Its timbre belongs to elapsed audio
 * time, so observation playback speed never transposes or stretches it. */
export function fillBlastSamples(samples: Float32Array, family: SoundFamily, variant: number) {
  const recipe: BlastRecipe = BLAST_RECIPES[family]
  let seed = soundSeed(family + variant) || 1
  const noise = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 0x80000000 - 1
  }
  const detune = 1 + noise() * 0.087
  const drift = noise() * Math.PI
  const filter = (hz: number) => 1 - Math.exp((-TAU * hz) / BLAST_SAMPLE_RATE)
  const attackFilter = filter(recipe.attack.colorHz)
  const bodyFilter = filter(recipe.body.colorHz * detune)
  const floorFilter = filter(48)
  const ringFrequencies = recipe.tail.metalHz.map((hz) => TAU * hz * detune)
  const endSeconds = samples.length / BLAST_SAMPLE_RATE
  let low = 0
  let middle = 0
  let edge = 0
  let phase = 0
  let peak = 0

  for (let i = 0; i < samples.length; i++) {
    const t = i / BLAST_SAMPLE_RATE
    const white = noise()
    low += (white - low) * floorFilter
    middle += (white - middle) * bodyFilter
    edge += (white - edge) * attackFilter

    const crack = (edge - middle * 0.76) * recipe.attack.level * Math.exp(-t / recipe.attack.decay)
    const surge = 1 + recipe.body.roll * (0.57 * Math.sin(t * 21.4 + drift) + 0.32 * Math.sin(t * 48.7 + drift * 0.7))
    const body = (middle - low) * surge * (0.75 * Math.exp(-t / recipe.body.decay) + 0.41 * Math.exp(-t / (recipe.body.decay * 0.19)))

    const weightHz = recipe.weight.endHz + (recipe.weight.startHz - recipe.weight.endHz) * Math.exp(-t / (recipe.weight.decay * 0.21))
    phase += (TAU * weightHz * detune) / BLAST_SAMPLE_RATE
    const pulse = (Math.sin(phase) + 0.36 * Math.sin(phase * 2.02) + 0.14 * Math.sin(phase * 2.96)) * recipe.weight.level * (1 - Math.exp(-t / 0.012)) * Math.exp(-t / recipe.weight.decay)

    const tailTime = Math.max(0, t - 0.028)
    const tailGate = Math.min(1, tailTime / 0.025) * Math.exp(-tailTime / recipe.tail.decay)
    let ring = 0
    for (let band = 0; band < ringFrequencies.length; band++) ring += (Math.sin(ringFrequencies[band]! * tailTime + Math.sin(t * 36 + band) * 0.3) * Math.exp(-tailTime * band * 2.3)) / (1 + band * 0.65)
    const grit = (edge - low) * recipe.tail.grit * (0.3 + 0.7 * Math.abs(Math.sin(t * 67.1 + drift) * Math.sin(t * 91.7 + drift * 2)))
    const boundaryFade = Math.min(1, t / 0.0025, (endSeconds - t) / 0.07)
    const sample = (crack + body + pulse + tailGate * (ring * recipe.tail.metalLevel + grit)) * boundaryFade
    samples[i] = sample
    peak = Math.max(peak, Math.abs(sample))
  }
  const scale = FILM_PEAK / (peak || 1)
  for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! * scale
}

export function createBlastLibrary(context: BaseAudioContext) {
  const library = new Map<SoundFamily, readonly AudioBuffer[]>()
  for (const family of Object.keys(BLAST_RECIPES) as SoundFamily[]) {
    const recipe = BLAST_RECIPES[family]
    const buffers = Array.from({ length: recipe.variants }, (_, variant) => {
      const buffer = context.createBuffer(1, Math.round(recipe.duration * BLAST_SAMPLE_RATE), BLAST_SAMPLE_RATE)
      fillBlastSamples(buffer.getChannelData(0), family, variant)
      return buffer
    })
    library.set(family, buffers)
  }
  return library
}
