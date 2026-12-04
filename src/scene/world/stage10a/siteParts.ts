import type { Stage2Materials } from '../stage2/stage2Materials'
import type { WorldPosition } from '../worldData'

import { getTerrainHeight } from '../stage2/terrainModel'

export interface SitePart {
  finish: keyof Stage2Materials
  position: WorldPosition
  size: WorldPosition
  color?: string
  pitch?: number
  yaw?: number
  roll?: number
  shape?: 'drum' | 'cylinder' | 'barrier' | 'gable' | 'tire' | 'threshold'
}

export function groundFooting(parts: SitePart[], x: number, z: number, w: number, d: number, offset: number) {
  const samples = [-0.5, 0, 0.5].flatMap((dx) => [-0.5, 0, 0.5].map((dz) => getTerrainHeight(x + w * dx, z + d * dz) + offset))
  const bottom = Math.min(...samples) - 0.26
  const top = Math.max(...samples) + 0.22
  parts.push({ finish: 'weatheredConcrete', position: [x, (bottom + top) / 2, z], size: [w, top - bottom, d] })
  return top
}

export type Box = (finish: SitePart['finish'], x: number, y: number, z: number, w: number, h: number, d: number, color?: string, pitch?: number, shape?: SitePart['shape']) => void

export function builder(parts: SitePart[], x0: number, y0: number, z0: number): Box {
  return (finish, x, y, z, w, h, d, color, pitch, shape) => parts.push({ finish, position: [x0 + x, y0 + y, z0 + z], size: [w, h, d], color, pitch, shape })
}
