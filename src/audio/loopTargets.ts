import { clamp, smoothstep } from '@/simulation/math'

import type { SoundPoint } from './blastEvents'
import type { LoopClip } from './loopRecipes'
import type { ListenerPose } from './propagation'

export interface LoopLayer {
  readonly clip: LoopClip
  readonly gain: number
  readonly cutoff: number
  readonly rate: number
}

export interface LoopTarget {
  readonly id: string
  readonly pan: number
  readonly priority: number
  readonly layers: readonly LoopLayer[]
}

export function localMix(pose: ListenerPose, [x, y, z]: SoundPoint, reach: number, near: number, width = 0.86) {
  const dx = x - pose.position[0]
  const dy = y - pose.position[1]
  const dz = z - pose.position[2]
  const distance = Math.hypot(dx, dy, dz)
  const relative = distance / near
  return {
    distance,
    gain: (1 - smoothstep(reach * 0.55, reach, distance)) / (1 + relative ** 1.28),
    tone: 1 / (1 + relative * 0.62),
    pan: width * clamp((dx * pose.right[0] + dy * pose.right[1] + dz * pose.right[2]) / Math.max(1, distance), -1, 1),
  }
}

export function loopLayer(clip: LoopClip, gain: number, cutoff: number, rate = 1): LoopLayer {
  return { clip, gain, cutoff, rate }
}

export function loopTarget(id: string, pan: number, layers: readonly LoopLayer[]): LoopTarget {
  return { id, pan, layers, priority: Math.hypot(...layers.map(({ gain }) => gain)) }
}

export function nearestPoint([x, y, z]: SoundPoint, lines: readonly (readonly SoundPoint[])[]): SoundPoint {
  let closest = lines[0]![0]!
  let best = Infinity
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay, az] = line[i - 1]!
      const [bx, by, bz] = line[i]!
      const dx = bx - ax
      const dy = by - ay
      const dz = bz - az
      const u = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1)
      const sx = ax + u * dx
      const sy = ay + u * dy
      const sz = az + u * dz
      const squared = (x - sx) ** 2 + (y - sy) ** 2 + (z - sz) ** 2
      if (squared >= best) continue
      best = squared
      closest = [sx, sy, sz]
    }
  }
  return closest
}
