import type { Stage2Materials } from '../stage2/stage2Materials'
import type { WorldPosition, XZPoint } from '../worldData'

import { getTerrainHeight } from '../stage2/terrainModel'
import { creekSection, CREEK_CROSSING_Z } from './coastalCreek'

export interface SitePart {
  finish: keyof Stage2Materials
  position: WorldPosition
  size: WorldPosition
  color?: string
  pitch?: number
  yaw?: number
  roll?: number
  round?: boolean
}
export const HARBOR_ACCESS: readonly XZPoint[] = [
  [-2975, 4610],
  [-2995, 4555],
  [-3026, 4494],
  [-3039, 4433],
  [-3057, 4408],
  [-3093, 4404],
]
export const JUNCTION_ACCESS: readonly XZPoint[] = [
  [5042, 447],
  [5034, 453],
  [5028, 466],
  [5004, 483],
]
export const SERVICE_BUILDINGS = [
  { name: 'gate office', x: -3030, z: 4431, w: 11, d: 7 },
  { name: 'mess hall', x: -3071, z: 4436, w: 28, d: 11 },
  { name: 'repair bay', x: -3094, z: 4413, w: 22, d: 12 },
] as const

function groundFooting(parts: SitePart[], x: number, z: number, w: number, d: number, offset: number) {
  const samples = [-0.5, 0, 0.5].flatMap((dx) => [-0.5, 0, 0.5].map((dz) => getTerrainHeight(x + w * dx, z + d * dz) + offset))
  const bottom = Math.min(...samples) - 0.26,
    top = Math.max(...samples) + 0.22
  parts.push({ finish: 'weatheredConcrete', position: [x, (bottom + top) / 2, z], size: [w, top - bottom, d] })
  return top
}
type Box = (finish: SitePart['finish'], x: number, y: number, z: number, w: number, h: number, d: number, color?: string, pitch?: number) => void
function builder(parts: SitePart[], x0: number, y0: number, z0: number): Box {
  return (finish, x, y, z, w, h, d, color, pitch) => parts.push({ finish, position: [x0 + x, y0 + y, z0 + z], size: [w, h, d], color, pitch })
}
function gable(box: Box, w: number, d: number, eave: number, rise: number, tint: string) {
  const half = d / 2 + 0.45,
    length = Math.hypot(half, rise),
    angle = Math.atan2(rise, half)
  for (const side of [-1, 1]) box('warehouseRoof', 0, eave + rise / 2, (side * half) / 2, w + 1, 0.19, length, tint, side * angle)
}

export function harborServiceParts() {
  const parts: SitePart[] = []
  for (const b of SERVICE_BUILDINGS) {
    const base = groundFooting(parts, b.x, b.z, b.w + 1, b.d + 1, 0.24)
    const box = builder(parts, b.x, base, b.z)
    if (b.name === 'gate office') {
      box('concrete', 0, 1.85, 0, b.w, 3.7, b.d, '#e7dfc2')
      box('warehouseRoof', 0, 3.86, -0.5, 12, 0.3, 9, '#b7c3bd')
      box('darkSteel', 1.65, 2.08, -3.55, 6.15, 1.15, 0.12)
      box('darkSteel', 5.55, 2.08, -0.2, 0.12, 1.15, 5.9)
      box('warehouseDoor', -3.38, 1.17, -3.56, 1.45, 2.34, 0.13)
      box('stripe', -3.38, 2.84, -3.69, 0.95, 0.22, 0.24)
      for (const dx of [-4.6, 4.6]) {
        const bottom = getTerrainHeight(b.x + dx, b.z - 4.75) + 0.24 - base - 0.02
        box('steel', dx, (bottom + 3.74) / 2, -4.75, 0.14, 3.74 - bottom, 0.14)
      }
      // Raised arm over the private apron entrance.
      const entry = getTerrainHeight(b.x - 9, b.z + 2.7) + 0.24
      box('paintedSteel', -9, entry - base + 0.7, 2.7, 0.6, 1.44, 0.61)
      parts.push({ finish: 'stripe', position: [b.x - 9.7, entry + 3.24, b.z + 2.7], size: [0.15, 5.05, 0.18], roll: 0.27 })
    } else if (b.name === 'mess hall') {
      box('warehouseWall', 0, 2.15, 0, b.w, 4.3, b.d, '#e6e0b8')
      gable(box, b.w, b.d, 4.29, 1.56, '#bfab92')
      box('concrete', 0, 0.15, -6.65, 28.5, 0.3, 2.5)
      box('warehouseRoof', 0, 3.25, -6.58, 29, 0.16, 2.8, '#c8b89e', -0.085)
      for (const dx of [-12.8, -7.8, -2.8, 2.8, 7.8, 12.8]) {
        box('darkSteel', dx, 2.14, -5.57, 2.2, 1.23, 0.14)
        box('stripe', dx, 2.25, -5.65, 1.9, 0.62, 0.04, '#bebb96')
        box('paintedSteel', dx, 1.61, -7.7, 0.13, 3.22, 0.13)
      }
      box('warehouseDoor', 0, 1.23, -5.6, 1.5, 2.45, 0.2)
      box('steel', 9, 5.65, 1.4, 0.9, 2.8, 1.05)
      box('darkSteel', 9, 7.09, 1.4, 1.45, 0.16, 1.5)
      for (const dx of [-6, 4]) box('paintedSteel', dx, 0.62, -6.72, 3.25, 0.26, 0.65)
    } else {
      // Open front and two distinct service bays, with a high back wall.
      for (const dx of [-10.6, 10.6]) box('warehouseWall', dx, 3.45, 0, 0.45, 6.9, 12, '#c7bda7')
      box('warehouseWall', 0, 3.48, 5.8, 21.3, 6.96, 0.4)
      for (const dx of [-10.6, 0, 10.6]) {
        box('steel', dx, 3.35, -5.65, 0.32, 6.7, 0.32)
        box('stripe', dx, 0.78, -5.68, 0.4, 1.3, 0.4)
      }
      box('steel', 0, 6.65, -5.7, 21.6, 0.39, 0.34)
      box('warehouseRoof', 0, 7.13, -0.38, 23.6, 0.34, 14.5, '#abbac0', -0.046)
      box('warehouseDoor', 5.35, 5.35, -5.58, 10.2, 2.55, 0.2)
      box('paintedSteel', -5.2, 0.93, 4.3, 7.8, 0.32, 1.7)
      for (const dx of [-8.5, -1.9]) box('darkSteel', dx, 0.45, 4.3, 0.38, 0.9, 1.3)
      box('paintedSteel', 4.9, 0.95, 2.5, 2.8, 1.9, 1.5, '#b8a281')
      for (const dx of [-5.5, 5.5]) box('stripe', dx, 6.41, -5.92, 2.2, 0.17, 0.14)
    }
  }
  // Covered waste bins and a drum stand discharge to the grated yard sump.
  for (const [i, x] of [-3110, -3113.2].entries()) {
    const y = getTerrainHeight(x, 4403) + 0.24
    parts.push({ finish: 'paintedSteel', position: [x, y + 0.82, 4403], size: [2.55, 1.68, 1.65], color: i ? '#a7b68b' : '#bf9879' })
    parts.push({ finish: 'darkSteel', position: [x, y + 1.69, 4403], size: [2.68, 0.17, 1.81], pitch: 0.07 })
  }
  for (const x of [-3087, -3086.2, -3086.6]) {
    const z = x === -3086.6 ? 4405.2 : 4404.5
    parts.push({ finish: 'paintedSteel', position: [x, getTerrainHeight(x, z) + 0.68, z], size: [0.6, 0.92, 0.6], color: '#b6926f', round: true })
  }
  for (let i = 0; i < 15; i++) {
    const x = -3088 + i * 0.24,
      z = 4401.4
    parts.push({ finish: 'darkSteel', position: [x, getTerrainHeight(x, z) + 0.28, z], size: [0.12, 0.07, 0.78] })
  }
  return parts
}

export function crossingParts() {
  const parts: SitePart[] = [],
    { x, z } = creekSection(CREEK_CROSSING_Z)
  const west = x - 11,
    east = x + 11
  const yw = groundFooting(parts, west, z, 2.4, 4.9, 0),
    ye = groundFooting(parts, east, z, 2.4, 4.9, 0)
  const slope = (ye - yw) / (east - west),
    roll = Math.atan(slope)
  const y = (ye + yw) / 2
  for (const dz of [-1.52, 1.52]) parts.push({ finish: 'darkSteel', position: [x, y + 0.21, z + dz], size: [22.9, 0.42, 0.23], roll })
  for (let i = 0; i < 40; i++) {
    const dx = (i - 19.5) * 0.58
    parts.push({ finish: 'weatheredConcrete', position: [x + dx, y + 0.52 + dx * slope, z], size: [0.57, 0.22, 3.9], roll, color: i % 7 === 0 ? '#a79880' : '#c6bca3' })
  }
  // Match the top plane to the end plank and the draped gravel at each bank.
  for (const side of [-1, 1]) {
    const inner = side * 11.54,
      outer = side * 19
    const deckTop = y + 0.63 + inner * slope
    const trackTop = getTerrainHeight(x + outer, z) + 0.035
    const pitch = Math.atan((trackTop - deckTop) / (outer - inner))
    const thickness = 0.14
    parts.push({
      finish: 'weatheredConcrete',
      position: [x + (inner + outer) / 2, (deckTop + trackTop) / 2 - thickness / (2 * Math.cos(pitch)), z],
      size: [Math.hypot(outer - inner, trackTop - deckTop), thickness, 3.8],
      roll: pitch,
      color: '#c6bca3',
    })
  }
  for (const dx of [-10.8, -5.4, 0, 5.4, 10.8]) parts.push({ finish: 'paintedSteel', position: [x + dx, y + 1.17 + dx * slope, z + 1.8], size: [0.12, 1.15, 0.12] })
  parts.push({ finish: 'paintedSteel', position: [x, y + 1.74, z + 1.8], size: [21.9, 0.11, 0.12], roll })
  return parts
}
export function roadsideParts(site: 'junction' | 'wash') {
  const parts: SitePart[] = []
  const x = site === 'junction' ? 5020 : 3291,
    z = site === 'junction' ? 468 : -196
  const base = groundFooting(parts, x, z, 3.6, 0.8, 0)
  const box = builder(parts, x, base, z)
  for (const dx of [-1.3, 1.3]) box('steel', dx, 1.22, 0, 0.13, 2.55, 0.13)
  box('paintedSteel', 0, 2.17, -0.08, 3.55, 1.27, 0.13, site === 'junction' ? '#a5b395' : '#c4ac80')
  // Stencilled directional arrow and gauge stripes remain legible at road height.
  box('stripe', 0, 2.18, -0.17, 2.12, 0.18, 0.045)
  for (const dy of [-1, 1]) parts.push({ finish: 'stripe', position: [x + 0.88, base + 2.18 + dy * 0.17, z - 0.17], size: [0.62, 0.14, 0.045], roll: dy * -0.56 })
  if (site === 'junction') {
    for (const [dx, dz] of [
      [-22, 12],
      [-16, 9],
      [-9, 7],
    ] as const) {
      const px = x + dx,
        pz = z + dz
      parts.push({ finish: 'weatheredConcrete', position: [px, getTerrainHeight(px, pz) + 0.46, pz], size: [3.8, 0.98, 0.77], yaw: 0.38 })
    }
    const cabinetBase = groundFooting(parts, x - 14, z + 12, 2.65, 1.58, 0)
    parts.push({ finish: 'warehouseDoor', position: [x - 14, cabinetBase + 1.15, z + 12], size: [2.45, 2.3, 1.35] })
  } else {
    for (const [dx, dz] of [
      [-6, -2],
      [7, 3],
      [22, 8],
    ] as const) {
      const px = x + dx,
        pz = z + dz,
        h = getTerrainHeight(px, pz)
      parts.push({ finish: 'weatheredConcrete', position: [px, h + 0.63, pz], size: [0.32, 1.4, 0.32] })
      parts.push({ finish: 'stripe', position: [px, h + 1.11, pz], size: [0.34, 0.25, 0.34] })
    }
  }
  return parts
}
