import type { BlastSound, SoundPoint } from './blastEvents'

export const SOUND_SPEED = 343
export const SOUND_RANGE = 12_000
const MAX_TRAVEL_SECONDS = SOUND_RANGE / SOUND_SPEED

export interface ListenerPose {
  readonly position: SoundPoint
  readonly right: SoundPoint
}

export interface ListenerSample extends ListenerPose {
  readonly time: number
  readonly cameraRequest: number
}

export interface BlastArrival {
  readonly event: BlastSound
  readonly time: number
  readonly distance: number
  readonly gain: number
  readonly cutoff: number
  readonly pan: number
}

const dot = (a: SoundPoint, b: SoundPoint) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const minus = (a: SoundPoint, b: SoundPoint): SoundPoint => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const lerp = (a: SoundPoint, b: SoundPoint, u: number): SoundPoint => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

export function spatialMix(position: SoundPoint, pose: ListenerPose) {
  const offset = minus(position, pose.position)
  const distance = Math.sqrt(dot(offset, offset))
  const edge = Math.max(0, Math.min(1, (SOUND_RANGE - distance) / 1500))
  const direction = distance > 0 ? dot(offset, pose.right) / (distance * (Math.sqrt(dot(pose.right, pose.right)) || 1)) : 0
  return {
    distance,
    gain: edge * edge * (3 - 2 * edge) * (1 + distance / 170) ** -1.05,
    cutoff: 850 + 7200 / (1 + (distance / 325) ** 1.35),
    pan: Math.max(-0.86, Math.min(0.86, direction * 0.86)),
  }
}

/** Intersect the camera segment with the expanding sphere. The squared gap
 * can dip inside the wave even when both camera samples are outside it. */
export function crossWave(event: BlastSound, from: ListenerSample, to: ListenerSample): BlastArrival | undefined {
  const dt = to.time - from.time
  const start = Math.max(from.time, event.atSeconds)
  const end = Math.min(to.time, event.atSeconds + MAX_TRAVEL_SECONDS)
  if (dt <= 0 || end < start) return

  const initialFraction = (start - from.time) / dt
  const finalFraction = (end - from.time) / dt
  const startPosition = lerp(from.position, to.position, initialFraction)
  const p = minus(startPosition, event.position)
  const step = minus(lerp(from.position, to.position, finalFraction), startPosition)
  const radius = (start - event.atSeconds) * SOUND_SPEED
  const growth = (end - start) * SOUND_SPEED
  const c = dot(p, p) - radius * radius
  // A front already at or behind the previous sample has passed. The
  // exact zero-distance case at a newly crossed emission is still eligible.
  if (c <= 0 && (start === from.time || start !== event.atSeconds || c < 0)) return

  let u = 0
  if (c > 0) {
    const a = dot(step, step) - growth * growth
    const b = 2 * (dot(p, step) - radius * growth)
    const gap = (x: number) => (a * x + b) * x + c
    let low = 0
    let high = 1
    if (gap(high) > 0) {
      if (a <= 0 || b >= 0) return
      high = -b / (2 * a)
      if (high >= 1 || gap(high) > 0) return
    }
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) * 0.5
      if (gap(mid) > 0) low = mid
      else high = mid
    }
    u = high
  }
  const fraction = initialFraction + (finalFraction - initialFraction) * u
  const mix = spatialMix(event.position, { position: lerp(from.position, to.position, fraction), right: lerp(from.right, to.right, fraction) })
  if (mix.gain > 0) return { event, time: start + (end - start) * u, ...mix }
}

export class ArrivalTracker {
  private previous?: ListenerSample
  private readonly delivered = new Set<string>()
  private readonly events: readonly BlastSound[]

  constructor(events: readonly BlastSound[]) {
    this.events = events
  }

  jump(backward: boolean) {
    this.previous = undefined
    if (backward) this.delivered.clear()
  }

  sample(next: ListenerSample, audible: boolean): BlastArrival[] {
    const from = this.previous
    this.previous = next
    const arrivals: BlastArrival[] = []
    if (!from || !audible || from.cameraRequest !== next.cameraRequest || from.time >= next.time) return arrivals
    for (const event of this.events) {
      if (event.atSeconds > next.time) break
      if (from.time > event.atSeconds + MAX_TRAVEL_SECONDS || this.delivered.has(event.id)) continue
      const arrival = crossWave(event, from, next)
      if (!arrival) continue
      arrivals.push(arrival)
    }
    return arrivals
  }

  markDelivered(event: BlastSound) {
    this.delivered.add(event.id)
  }
}
