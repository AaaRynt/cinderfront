import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'

interface SurfaceRecipe {
  readonly meters: readonly [number, number]
  readonly panels: readonly [number, number]
  readonly ribs: number
  readonly streaks: number
  readonly wear: number
  readonly relief: number
  readonly contrast: number
}

/** Tile size is in model meters. Relief and exposed substrate share the panel mask. */
export const SURFACE_RECIPES = {
  paint: { meters: [5.4, 4.2], panels: [3, 2], ribs: 0, streaks: 0.13, wear: 0.36, relief: 0.34, contrast: 0.4 },
  armor: { meters: [4.2, 3.6], panels: [3, 2], ribs: 0, streaks: 0.15, wear: 0.44, relief: 0.4, contrast: 0.55 },
  airframe: { meters: [5.6, 6.6], panels: [3, 4], ribs: 0, streaks: 0.05, wear: 0.12, relief: 0.14, contrast: 0.33 },
  marine: { meters: [19.2, 8], panels: [3, 2], ribs: 0, streaks: 0.23, wear: 0.32, relief: 0.31, contrast: 0.52 },
  traction: { meters: [6, 7.2], panels: [2, 3], ribs: 0, streaks: 0.08, wear: 0.1, relief: 0.48, contrast: 0.49 },
  rubber: { meters: [0.82, 0.48], panels: [0, 0], ribs: 4, streaks: 0, wear: 0, relief: 0.53, contrast: 0.32 },
  metal: { meters: [2.6, 3], panels: [0, 2], ribs: 0, streaks: 0.18, wear: 0.19, relief: 0.26, contrast: 0.47 },
  concrete: { meters: [14, 11], panels: [2, 2], ribs: 0, streaks: 0.24, wear: 0, relief: 0.29, contrast: 0.49 },
  cladding: { meters: [8, 9.6], panels: [2, 2], ribs: 12, streaks: 0.26, wear: 0.32, relief: 0.56, contrast: 0.49 },
  roof: { meters: [8.4, 12], panels: [3, 2], ribs: 6, streaks: 0.18, wear: 0.24, relief: 0.45, contrast: 0.43 },
  tank: { meters: [25, 10.5], panels: [2, 2], ribs: 0, streaks: 0.26, wear: 0.33, relief: 0.29, contrast: 0.52 },
  pipe: { meters: [2.4, 12], panels: [0, 3], ribs: 0, streaks: 0.16, wear: 0.29, relief: 0.33, contrast: 0.42 },
  wreck: { meters: [8, 7], panels: [0, 0], ribs: 0, streaks: 0.18, wear: 0.25, relief: 0.48, contrast: 0.67 },
  fabric: { meters: [3.2, 2.8], panels: [2, 1], ribs: 0, streaks: 0.16, wear: 0, relief: 0.33, contrast: 0.34 },
  wood: { meters: [2.2, 1.9], panels: [5, 1], ribs: 0, streaks: 0.3, wear: 0, relief: 0.36, contrast: 0.52 },
  glass: { meters: [2.6, 2], panels: [0, 0], ribs: 0, streaks: 0.08, wear: 0, relief: 0.025, contrast: 0.27 },
  asphalt: { meters: [1.35, 1.35], panels: [0, 0], ribs: 0, streaks: 0, wear: 0, relief: 0.32, contrast: 0.55 },
  ballast: { meters: [1.8, 1.8], panels: [0, 0], ribs: 0, streaks: 0, wear: 0, relief: 0.72, contrast: 0.79 },
  soil: { meters: [3.2, 3.2], panels: [0, 0], ribs: 0, streaks: 0, wear: 0, relief: 0.29, contrast: 0.66 },
  slab: { meters: [2.6, 2.6], panels: [0, 0], ribs: 0, streaks: 0.08, wear: 0, relief: 0.43, contrast: 0.52 },
} as const satisfies Record<string, SurfaceRecipe>

export type SurfaceFamily = keyof typeof SURFACE_RECIPES
const families = Object.keys(SURFACE_RECIPES) as SurfaceFamily[]
export const SURFACE_LAYERS = Object.fromEntries(families.map((family, index) => [family, index])) as Record<SurfaceFamily, number>
export const STENCIL_LAYER = families.length
const SIZE = 128
const STRIDE = SIZE * SIZE * 4

const unit = (value: number) => Math.min(1, Math.max(0, value))
const fract = (value: number) => value - Math.floor(value)
const envelope = (start: number, end: number, value: number) => {
  const t = unit((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}
const byte = (value: number) => Math.round(unit(value) * 255)
const wrap = (value: number, size: number) => ((value % size) + size) % size

function hash(x: number, y: number, seed: number) {
  let bits = Math.imul(x + seed, 0x45d9f3b) ^ Math.imul(y + 43, 0x27d4eb2d)
  bits = Math.imul(bits ^ (bits >>> 16), 0x85ebca6b)
  return ((bits ^ (bits >>> 13)) >>> 0) / 0x100000000
}

function noise(u: number, v: number, cols: number, rows: number, seed: number) {
  const x = u * cols
  const y = v * rows
  const i = Math.floor(x)
  const j = Math.floor(y)
  const tx = envelope(0, 1, x - i)
  const ty = envelope(0, 1, y - j)
  const a = wrap(i, cols)
  const b = (a + 1) % cols
  const c = wrap(j, rows)
  const d = (c + 1) % rows
  const lower = hash(a, c, seed) * (1 - tx) + hash(b, c, seed) * tx
  const upper = hash(a, d, seed) * (1 - tx) + hash(b, d, seed) * tx
  return lower * (1 - ty) + upper * ty
}

function groove(coordinate: number, count: number, width: number) {
  if (count === 0) return 0
  const cell = fract(coordinate * count)
  return 1 - envelope(0, width, Math.min(cell, 1 - cell))
}

function bakeSurface(layer: number, family: SurfaceFamily, albedo: Uint8Array, properties: Uint8Array) {
  const recipe: SurfaceRecipe = SURFACE_RECIPES[family]
  const height = new Float32Array(SIZE * SIZE)
  const seed = 537 + layer * 97
  const fineJoints = family === 'airframe' || family === 'concrete'
  const porous = family === 'concrete' || family === 'wreck' || family === 'slab'
  const sortedAggregate = family === 'asphalt' || family === 'ballast'
  const granular = sortedAggregate || family === 'soil' || family === 'slab'
  const exposedSheet = family === 'roof' || family === 'cladding'
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = (x + 0.5) / SIZE
      const v = (y + 0.5) / SIZE
      const coarse = noise(u, v, 3, 3, seed)
      const flecks = noise(u, v, 17, 15, seed + 19)
      const wash = noise(u, v, 22, 2, seed + 59)
      const grain = hash(x, y, seed + 17) - 0.5
      const stagger = ((Math.floor(v * recipe.panels[1]) % 2) * 0.5) / Math.max(recipe.panels[0], 1)
      const joint = Math.max(groove(u + stagger, recipe.panels[0], fineJoints ? 0.036 : 0.065), groove(v, recipe.panels[1], fineJoints ? 0.031 : 0.047))
      const rib = groove(family === 'rubber' ? u + Math.abs(v - 0.5) * 0.23 : u, recipe.ribs, 0.31)
      const fastener = exposedSheet ? groove(u, 8, 0.13) * groove(v, 6, 0.08) : 0
      const runoff = exposedSheet ? envelope(0.62, 0.94, wash + joint * 0.11) * (0.14 + 0.86 * groove(u, 8, 0.21)) : 0
      const stain = recipe.streaks * (envelope(0.4, 0.87, wash) * (0.52 + 0.48 * coarse) + 0.32 * runoff)
      const chip = recipe.wear * envelope(0.72, 0.95, flecks + joint * 0.24 + coarse * 0.1 + 0.65 * fastener)
      const aggregate = sortedAggregate ? envelope(0.56, 0.81, flecks * 0.86 + grain * 0.42 + 0.09) : 0
      const grains = aggregate * (family === 'ballast' ? 0.24 : 0.13)
      const pit = porous ? envelope(0.68, 0.89, flecks) * 0.16 : 0
      // Wide variation belongs to the world-space finish. Tiled ground
      // carries only aggregate and fine relief.
      const broadTint = granular ? 0 : recipe.contrast * (coarse - 0.5) * 0.5
      const shade = 0.895 + broadTint + (flecks - 0.5) * 0.065 + grain * 0.055 - (fineJoints ? 0.072 : 0.12) * joint - rib * 0.088 - stain * 0.23 - pit * 0.35 + grains
      const i = y * SIZE + x
      const offset = layer * STRIDE + i * 4
      // Albedo RGB is sRGB. Its alpha contains grime; the other tile is linear data.
      albedo.set([byte(shade + stain * 0.1), byte(shade), byte(shade - stain * 0.14), byte(stain + pit)], offset)
      height[i] = (0.13 * grain + 0.06 * coarse + 0.2 * flecks - 0.72 * joint - 0.82 * rib - 0.6 * chip - pit + aggregate * 0.51) * recipe.relief
      properties[offset + 2] = byte(0.48 + (granular ? flecks - 0.5 : coarse - 0.5) * 0.3 + stain * 0.62 + pit * 0.3 - 0.38 * chip + aggregate * 0.11)
      properties[offset + 3] = byte(chip)
    }
  }
  for (let y = 0; y < SIZE; y++) {
    const above = (y + 1) % SIZE
    const below = wrap(y - 1, SIZE)
    for (let x = 0; x < SIZE; x++) {
      const offset = layer * STRIDE + (y * SIZE + x) * 4
      const dx = height[y * SIZE + wrap(x - 1, SIZE)]! - height[y * SIZE + ((x + 1) % SIZE)]!
      const dy = height[below * SIZE + x]! - height[above * SIZE + x]!
      properties[offset] = byte(0.5 + dx * 0.42)
      properties[offset + 1] = byte(0.5 + dy * 0.42)
    }
  }
}

// Nine 40-pixel cells with padded edges. Tank labels follow the authored IDs.
const letters: Readonly<Record<string, readonly number[]>> = {
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 16, 30, 1, 1, 30],
  '6': [14, 16, 16, 30, 17, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14],
  F: [31, 16, 16, 30, 16, 16, 16],
  W: [17, 17, 17, 21, 21, 21, 10],
}

function bakeStencils(albedo: Uint8Array) {
  const labels = ['01', '02', '03', '04', '05', '06', '07', '08', 'FW']
  for (const [slot, label] of labels.entries()) {
    const left = (slot % 3) * 40 + 4
    const bottom = Math.floor(slot / 3) * 40 + 5
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 32; x++) {
        const column = Math.floor((x - 3) / 2.45)
        const glyph = label[column < 6 ? 0 : 1]
        const row = 6 - Math.floor((y - 3) / 3.4)
        const bit = column < 6 ? column : column - 6
        const ink = glyph && bit >= 0 && bit < 5 && row >= 0 && row < 7 && letters[glyph]![row]! & (16 >> bit)
        const frame = (x === 0 || x === 31 || y === 0 || y === 29) && (x + y) % 5 !== 0
        const color = ink ? [43, 54, 52] : [183, 179, 155]
        const worn = hash(x, y, slot + 160) < 0.13
        const alpha = ink || (frame && !worn) ? (worn ? 178 : 255) : worn ? 48 : 134
        albedo.set([...color, alpha], STENCIL_LAYER * STRIDE + ((bottom + y) * SIZE + left + x) * 4)
      }
    }
  }
}

function texture(data: Uint8Array, layers: number, name: string) {
  const result = new DataArrayTexture(data, SIZE, SIZE, layers)
  result.name = name
  result.wrapS = result.wrapT = RepeatWrapping
  result.magFilter = LinearFilter
  result.minFilter = LinearMipmapLinearFilter
  result.generateMipmaps = true
  result.anisotropy = 4
  result.needsUpdate = true
  return result
}

function createSurfaceTextures() {
  const start = performance.now()
  const albedo = new Uint8Array(STRIDE * (families.length + 1))
  const properties = new Uint8Array(STRIDE * families.length)
  families.forEach((family, layer) => bakeSurface(layer, family, albedo, properties))
  bakeStencils(albedo)
  const color = texture(albedo, families.length + 1, 'cinderfront-surface-albedo')
  color.colorSpace = SRGBColorSpace
  const relief = texture(properties, families.length, 'cinderfront-surface-relief')
  return { color, relief, generationMs: performance.now() - start }
}

// Finite CPU templates can be re-uploaded after a restored context or a remount.
let textures: ReturnType<typeof createSurfaceTextures> | undefined
let viewers = 0
export function surfaceTextures() {
  return (textures ??= createSurfaceTextures())
}

export function retainSurfaceTextures() {
  viewers++
  return () => {
    viewers--
    if (viewers !== 0 || !textures) return
    textures.color.dispose()
    textures.relief.dispose()
  }
}
