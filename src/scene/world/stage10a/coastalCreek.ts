import { MathUtils } from 'three'

import type { XZPoint } from '../worldData'

// X, Z, water elevation in map metres, and wetted half-width. The seep starts
// below the bluff toe. Its only receiving water is the sea at the last station.
export const CREEK_STATIONS = [
  [2845, -2424, 4.08, 2.1],
  [2830, -2450, 3.78, 2.7],
  [2795, -2510, 3.39, 3.4],
  [2804, -2550, 3.12, 3.65],
  [2840, -2640, 2.55, 4.1],
  [2880, -2720, 2.04, 3.6],
  [2870, -2790, 1.59, 4.55],
  [2822, -2860, 1.08, 4.2],
  [2840, -2910, 0.69, 4.65],
  [2860, -2979, -0.12, 5.5],
] as const
export const CREEK_HEAD_Z = CREEK_STATIONS[0][1]
export const CREEK_OUTLET = CREEK_STATIONS[9]
export const CREEK_CROSSING_Z = -2562
// Edges coincide with original mainland grid lines. The patch is smaller than
// 0.16 km² and lies wholly on one straight edge of the mapped coast.
export const CREEK_PATCH = { west: 2725, east: 2950, south: -3075, north: -2400 } as const
export const CREEK_COAST = [
  [2400, -2910],
  [3000, -3000],
] as const satisfies readonly XZPoint[]
export function inCreekPatch(x: number, z: number) {
  return x >= CREEK_PATCH.west && x <= CREEK_PATCH.east && z >= CREEK_PATCH.south && z <= CREEK_PATCH.north
}
function centerSlope(i: number) {
  const a = CREEK_STATIONS[Math.max(0, i - 1)]!,
    b = CREEK_STATIONS[Math.min(i + 1, CREEK_STATIONS.length - 1)]!
  return (b[0] - a[0]) / (b[1] - a[1])
}
export function creekSection(z: number) {
  const i = Math.max(
    0,
    Math.min(
      CREEK_STATIONS.length - 2,
      CREEK_STATIONS.findLastIndex((p) => p[1] >= z),
    ),
  )
  const a = CREEK_STATIONS[i]!,
    b = CREEK_STATIONS[i + 1]!,
    dz = b[1] - a[1]
  const t = MathUtils.clamp((z - a[1]) / dz, 0, 1),
    blend = t * t * (3 - 2 * t)
  const x = MathUtils.lerp(a[0], b[0], blend) + dz * t * (1 - t) * ((1 - t) * centerSlope(i) - t * centerSlope(i + 1))
  const water = MathUtils.lerp(a[2], b[2], t) + Math.min(0, z - CREEK_OUTLET[1]) * 0.027
  const width = MathUtils.lerp(a[3], b[3], blend)
  // The inside of a bend has a shallow bar and a longer damp toe.
  const bend = MathUtils.clamp((((6 - 12 * t) * (b[0] - a[0]) + dz * ((6 * t - 4) * centerSlope(i) + (6 * t - 2) * centerSlope(i + 1))) / (dz * dz)) * 34, -1, 1)
  return { x, z, water, width, bend }
}
export type CreekSection = ReturnType<typeof creekSection>
export function creekBankX(section: CreekSection, side: number, fraction = 1) {
  return section.x + side * section.width * (1 + side * section.bend * 0.17) * fraction
}
export function creekBedHeight(section: CreekSection, x: number, original: number) {
  const side = x < section.x ? -1 : 1
  const r = (x - section.x) / (creekBankX(section, side) - section.x)
  const innerBar = Math.max(0, side * section.bend)
  const depth = 0.32 + 0.028 * section.width
  const bank = section.water + 0.48 + 0.44 * (1 - innerBar)
  let channel = MathUtils.lerp(section.water - depth, section.water, Math.pow(Math.min(1, r), 2.2 - innerBar))
  if (r > 1) channel = MathUtils.lerp(section.water, bank, MathUtils.smoothstep(r, 1, 2.5 + innerBar))
  const outside = MathUtils.smoothstep(r, 2.5 + innerBar, 9.5)
  const upstream = MathUtils.smoothstep(section.z, CREEK_HEAD_Z, CREEK_HEAD_Z + 16)
  const offshore = 1 - MathUtils.smoothstep(section.z, CREEK_PATCH.south, CREEK_PATCH.south + 18)
  return MathUtils.lerp(channel, original, Math.max(outside, upstream, offshore))
}

export interface CreekRow {
  section: CreekSection
  xs: number[]
  mapHeights: number[]
  presentedHeights: number[]
}
const center = 2840,
  halfWidth = 4
const ordered = (values: number[]) => [...new Set(values)].sort((a, b) => a - b)

/** Cross-sections share bed and bank breaklines. Straight perimeter rows
 * include every original grid vertex, so the outer edges remain watertight. */
export function createCreekRows(baseXs: readonly number[], baseZs: readonly number[], baseMap: (x: number, z: number) => number, basePresented: (x: number, z: number) => number): CreekRow[] {
  const { west, east, south, north } = CREEK_PATCH
  const columns = ordered([...baseXs.filter((x) => x >= west && x <= east), ...[-1, 1].flatMap((side) => [0, 0.48, 0.8, 1, 1.3, 2, 3.5, 5.5, 9.5].map((r) => center + side * halfWidth * r))])
  const zs = ordered([...baseZs.filter((z) => z >= south && z <= north), ...CREEK_STATIONS.map((p) => p[1]), CREEK_CROSSING_Z, ...Array.from({ length: Math.ceil((north - south) / 5) }, (_, i) => south + i * 5)])
  return zs.map((z) => {
    const section = creekSection(z)
    const warp = MathUtils.smoothstep(z, south, south + 16) * (1 - MathUtils.smoothstep(z, north - 12, north))
    const xs = columns.map((ref) => {
      const side = ref < center ? -1 : 1,
        edge = side < 0 ? west : east
      const offset = Math.abs(ref - center) / halfWidth
      const mapped = offset <= 9.5 ? creekBankX(section, side, offset) : MathUtils.lerp(creekBankX(section, side, 9.5), edge, (offset - 9.5) / (Math.abs(edge - center) / halfWidth - 9.5))
      return MathUtils.lerp(ref, mapped, warp)
    })
    // The coarse mesh remaps its grid vertices before interpolation. Carry
    // that same plane to the refined boundary; remapping a newly interpolated
    // highland value here would create a step at the 18 m profile break.
    return { section, xs, mapHeights: xs.map((x) => creekBedHeight(section, x, baseMap(x, z))), presentedHeights: xs.map((x) => creekBedHeight(section, x, basePresented(x, z))) }
  })
}

/** Barycentric sampling of the same SW–NE diagonal emitted by the mainland. */
export function sampleCreekRows(rows: readonly CreekRow[], x: number, z: number, surface: 'mapHeights' | 'presentedHeights') {
  let lo = 0,
    hi = rows.length - 1
  while (hi - lo > 1) {
    const mid = (hi + lo) >>> 1
    if (rows[mid]!.section.z <= z) lo = mid
    else hi = mid
  }
  const a = rows[lo]!,
    b = rows[hi]!,
    t = (z - a.section.z) / (b.section.z - a.section.z)
  let left = 0,
    right = a.xs.length - 1
  while (right - left > 1) {
    const mid = (left + right) >>> 1
    if (MathUtils.lerp(a.xs[mid]!, b.xs[mid]!, t) <= x) left = mid
    else right = mid
  }
  const diag = MathUtils.lerp(a.xs[left]!, b.xs[right]!, t)
  const sw = a[surface][left]!,
    ne = b[surface][right]!
  if (x >= diag) {
    const weight = (x - diag) / (a.xs[right]! - a.xs[left]!)
    return (1 - t - weight) * sw + weight * a[surface][right]! + t * ne
  }
  const weight = (diag - x) / (b.xs[right]! - b.xs[left]!)
  return (1 - t) * sw + (t - weight) * ne + weight * b[surface][left]!
}
