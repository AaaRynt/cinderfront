import type { ServiceLabel } from '../stage10b/serviceBuildings'
import type { XZPoint } from '../worldData'

import { getTerrainHeight } from '../stage2/terrainModel'
import { harborServiceLayout, SERVICE_BUILDINGS } from '../stage10b/serviceBuildings'
import { creekSection, CREEK_CROSSING_Z } from './coastalCreek'
import { builder, groundFooting, type SitePart } from './siteParts'

export { harborServiceLayout, SERVICE_BUILDINGS }
export type { SitePart }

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
export function harborServiceParts() {
  return harborServiceLayout().parts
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
  box('paintedSteel', 0, 2.17, -0.07, 3.55, 1.22, 0.126, site === 'junction' ? '#a5b395' : '#c4ac80')
  for (const dx of [-1.39, 1.39]) for (const dy of [1.73, 2.61]) box('steel', dx, dy, -0.139, 0.072, 0.072, 0.048, '#c6bda5', Math.PI * 0.5, 'cylinder')
  if (site === 'junction') {
    for (const [dx, dz] of [
      [-22, 12],
      [-16, 9],
      [-9, 7],
    ] as const) {
      const px = x + dx,
        pz = z + dz
      parts.push({ finish: 'weatheredConcrete', position: [px, getTerrainHeight(px, pz) + 0.46, pz], size: [3.8, 0.98, 0.77], yaw: 0.38, shape: 'barrier' })
    }
    const cabinetBase = groundFooting(parts, x - 14, z + 12, 2.65, 1.58, 0)
    const cabinet = builder(parts, x - 14, cabinetBase, z + 12)
    cabinet('warehouseDoor', 0, 1.15, 0, 2.45, 2.3, 1.35, '#bac3ac')
    cabinet('paintedSteel', 0, 2.32, 0, 2.55, 0.15, 1.49, '#a4a99a')
    cabinet('steel', 0.42, 1.07, -0.707, 0.18, 0.055, 0.071, '#d0ccad')
    for (const xx of [-0.7, 0.75]) for (const y of [1.62, 1.72, 1.82]) cabinet('darkSteel', xx, y, -0.686, 0.54, 0.045, 0.025, '#9dada0')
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

export function roadsideLabel(site: 'junction' | 'wash'): ServiceLabel {
  const [x, z] = site === 'junction' ? [5020, 468] : [3291, -196]
  const face = roadsideParts(site).find((part) => part.finish === 'paintedSteel')!
  return { id: site, x, z: z - 0.137, y: face.position[1], width: 3.39, height: 1.09 }
}
