import type { Fixture } from './fixtures'

import { getTerrainHeight } from '../stage2/terrainModel'
import { bar, fittedPad, fixture } from './fixtures'

export function observationCabin() {
  const parts: Fixture[] = []
  const x = 2789,
    z = 3701
  const steel = '#a7b2a5',
    concrete = '#aaa792'
  const plinth = fittedPad('weatheredConcrete', [x, z], [7.3, 6.75], [1, 0], getTerrainHeight, 0.26, concrete)
  parts.push(plinth.part)
  const floor = plinth.top
  const deck = floor + 3.25
  const add = (finish: Fixture['finish'], a: number, y: number, c: number, w: number, h: number, d: number, tint?: string) => parts.push(fixture(finish, [x + a, y, z + c], [w, h, d], 0, tint))
  for (const a of [-2.28, 2.28])
    for (const c of [-2.34, 2.34]) {
      add('weatheredConcrete', a, floor + 0.18, c, 0.67, 0.36, 0.67, concrete)
      add('paintedSteel', a, (floor + deck) * 0.5 + 0.14, c, 0.25, deck - floor - 0.26, 0.25, steel)
    }
  for (const c of [-2.34, 2.34]) {
    parts.push(bar('paintedSteel', [x - 2.28, floor + 0.45, z + c], [x + 2.28, deck - 0.25, z + c], 0.125, steel))
  }
  add('steel', -0.26, deck - 0.11, 0, 6.36, 0.22, 5.3, steel)
  add('concrete', 0.29, deck + 0.17, 0, 4.67, 0.34, 4.28, '#999d8a')
  add('warehouseWall', 0.32, deck + 0.61, 0, 4.62, 0.76, 4.18, '#a3b0a4')
  add('warehouseWall', 0.32, deck + 2.5, 0, 4.66, 0.3, 4.21, '#9ba79a')
  for (const c of [-2.09, 2.09]) {
    add('serviceGlass', 0.32, deck + 1.69, c, 4.56, 1.34, 0.1, '#7c9ba3')
    for (const a of [-1.91, -0.49, 1.02, 2.6]) add('steel', a, deck + 1.69, c * 1.014, 0.115, 1.46, 0.14, steel)
  }
  add('serviceGlass', 2.64, deck + 1.69, 0, 0.11, 1.34, 4.17, '#7d96a1')
  add('serviceGlass', -2.0, deck + 1.69, -1.3, 0.11, 1.34, 1.49, '#78949d')
  add('serviceGlass', -2.0, deck + 1.69, 1.3, 0.11, 1.34, 1.49, '#78949d')
  add('warehouseDoor', -2.02, deck + 1.2, 0, 0.12, 2.38, 0.99, '#8c9a8c')
  add('warehouseRoof', 0.3, deck + 2.81, 0, 5.27, 0.29, 4.85, '#a5b0a3')
  add('paintedSteel', 0.3, deck + 2.97, 2.19, 5.2, 0.1, 0.22, steel)
  for (const c of [-2.64, 2.64]) {
    for (const a of [-3.3, -0.75, 2.75]) add('steel', a, deck + 0.56, c, 0.082, 1.12, 0.082, steel)
    parts.push(bar('steel', [x - 3.38, deck + 1.1, z + c], [x + 2.8, deck + 1.1, z + c], 0.085, steel))
  }

  const foot: readonly [number, number] = [x - 9.54, z]
  const lowerPad = fittedPad('weatheredConcrete', foot, [1.38, 2.1], [1, 0], getTerrainHeight, 0.09, concrete)
  parts.push(lowerPad.part)
  const bottom = lowerPad.top,
    span = 5.95
  const rise = deck - bottom
  const steps = Math.max(10, Math.ceil(rise / 0.265))
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps,
      stepY = bottom + (rise * (i + 1)) / steps
    add('steel', -9.4 + span * t, stepY - 0.058, 0, span / steps + 0.025, 0.116, 1.84, i % 4 ? '#a2ae9e' : '#b3bcad')
  }
  for (const c of [-0.92, 0.92]) {
    const a = x - 9.4,
      b = a + span
    parts.push(bar('paintedSteel', [a, bottom + 0.03, z + c], [b, deck - 0.18, z + c], 0.16, steel))
    parts.push(bar('steel', [a, bottom + 1.0, z + c], [b, deck + 1.08, z + c], 0.085, steel))
    for (const t of [0, 0.34, 0.68, 1]) add('steel', a - x + span * t, bottom + rise * t + 0.5, c, 0.074, 1.09, 0.074, steel)
  }

  const supply = fittedPad('weatheredConcrete', [x + 5.5, z + 3.6], [1.68, 1.85], [1, 0], getTerrainHeight, 0.15, concrete)
  parts.push(supply.part)
  add('paintedSteel', 5.5, supply.top + 0.77, 3.6, 1.04, 1.54, 0.86, '#8f9a77')
  add('darkSteel', 5.5, supply.top + 1.57, 3.6, 1.16, 0.1, 1.02, steel)
  add('steel', 5.5, supply.top + 0.89, 3.13, 0.2, 0.12, 0.08, steel)
  const conduit = [x + 5.5, z + 3.15] as const
  parts.push(bar('paintedSteel', [conduit[0], supply.top + 0.2, conduit[1]], [x + 2.8, floor + 0.14, z + 2.72], 0.115, steel))
  return parts
}

// Gravel joins the stair pad to the north shoulder of the original ridge road.
export const RADAR_WALK = [
  [2778.25, 3699.85],
  [2780.15, 3700.1],
  [2783.35, 3686.3],
  [2780.56, 3685.56],
] as const
