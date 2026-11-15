import { BoxGeometry, Path, PlaneGeometry, RingGeometry, Shape, ShapeGeometry } from 'three'

import type { PlanformPoint } from './modelGeometry'
import type { Point3 } from './openingModelGeometry'

import { bevelBox, clippedOutline, joinOpeningParts, loft, quadSurface, strut } from './openingModelGeometry'

const FLIGHT_DECK_TOP = 13.175
const DECK_PLAN = [
  [0, -126.6],
  [-11.8, -113],
  [-15.9, -91],
  [-15.9, 126.6],
  [15.9, 126.6],
  [15.9, -91],
  [11.8, -113],
] as const satisfies readonly PlanformPoint[]
const deckOutline = (y: number, taper = 1) => DECK_PLAN.map(([x, z]): Point3 => [x * taper, y, z * (0.85 + taper * 0.15)])

// Station, sheer half-beam, waterline half-beam, bilge half-beam, keel and sheer heights.
const HULL_STATIONS = [
  [-126.6, 0.8, 0.35, 0.22, -0.5, 12.05],
  [-123.2, 3.4, 1.1, 0.58, -2.2, 12.06],
  [-118, 8.1, 3.5, 2.4, -3.9, 12.1],
  [-111, 12.65, 7.4, 5.5, -5.65, 12.12],
  [-100, 14.5, 10.7, 8.2, -7.0, 12.15],
  [-87, 15.25, 12.85, 10.05, -7.55, 12.15],
  [-61, 15.32, 13.4, 10.55, -7.7, 12.15],
  [58, 15.4, 13.82, 10.8, -8.05, 12.15],
  [92, 15.4, 13.8, 10.8, -8.2, 12.15],
  [109, 15.4, 13.35, 10.55, -7.55, 12.15],
  [121, 15.4, 12.85, 10.2, -6.7, 12.15],
  [126.6, 15.25, 12.6, 10.0, -6.1, 12.15],
] as const

function hullRing([z, sheer, water, bilge, keel, top]: (typeof HULL_STATIONS)[number]): Point3[] {
  // Flared upper sides, a distinct turn of the bilge and a narrower flat keel.
  const starboard: Point3[] = [
    [sheer, top, z],
    [sheer * 0.994, top - 1.2, z],
    [water, 0, z],
    [bilge, (keel - 0.8) * 0.71, z],
    [bilge * 0.7, keel, z],
  ]
  return [...starboard, ...starboard.toReversed().map(([x, y, z]): Point3 => [-x, y, z])]
}

function sternTransom(ring: readonly Point3[]) {
  const [x, y, z] = ring[0]!
  const front = new Shape()
  front.moveTo(x, y)
  for (const [px, py] of ring.slice(1)) front.lineTo(px, py)
  front.closePath()

  const gate = new Path()
  gate.moveTo(-6.6, -0.8)
  gate.lineTo(-6.6, 7.65)
  gate.lineTo(6.6, 7.65)
  gate.lineTo(6.6, -0.8)
  gate.closePath()
  front.holes.push(gate)
  return new ShapeGeometry(front).translate(0, 0, z)
}

const hullRings = HULL_STATIONS.map(hullRing)
const gateRing = (z: number): Point3[] => [
  [-6.6, -0.8, z],
  [6.6, -0.8, z],
  [6.6, 7.65, z],
  [-6.6, 7.65, z],
]
const gateBacking = loft([gateRing(124.15), gateRing(126.6)], { openStart: true, openEnd: true, inward: true })
// The surrounding hull has a real opening. A dark, closed well-door sits behind the lip.
const sternRecess = joinOpeningParts([gateBacking, new BoxGeometry(13.2, 8.45, 0.18).translate(0, 3.425, 124.19), ...[-5, -2.5, 0, 2.5, 5].map((x) => new BoxGeometry(0.12, 8.2, 0.22).translate(x, 3.425, 124.33))])

const hull = joinOpeningParts([loft(hullRings, { openEnd: true }), sternTransom(hullRings.at(-1)!), loft([deckOutline(12.025, 0.944), deckOutline(12.32, 0.985), deckOutline(12.89), deckOutline(13.035)], { openEnd: true })])
const deck = loft([deckOutline(13.035), deckOutline(FLIGHT_DECK_TOP)], { openStart: true })

const elevators = [
  [-16.8, 12.72, 48],
  [16.8, 12.72, -54],
] as const satisfies readonly Point3[]
const elevatorDecks = joinOpeningParts(
  elevators.map(([x, y, z]) => {
    const outline = (level: number, halfWidth: number, halfLength: number): Point3[] => [
      [x - halfWidth, level, z - halfLength],
      [x + halfWidth, level, z - halfLength],
      [x + halfWidth, level, z + halfLength],
      [x - halfWidth, level, z + halfLength],
    ]
    return loft([outline(y - 0.25, 2.56, 8.86), outline(y - 0.12, 2.7, 9), outline(y + 0.25, 2.7, 9)])
  }),
)
const elevatorRims = joinOpeningParts(
  elevators.flatMap(([x, , z]) => {
    const side = Math.sign(x)
    return [new BoxGeometry(0.105, 0.12, 17.7).translate(x + side * 2.64, 12.83, z), ...[-1, 1].map((end) => new BoxGeometry(5.18, 0.12, 0.09).translate(x, 12.83, z + end * 8.95)), ...[-5.1, 0, 5.1].map((offset) => strut([side * 14.25, 10.4, z + offset], [side * 18.94, 12.44, z + offset], 0.29, 0.18))]
  }),
)

const bridgeBottom = clippedOutline(9.45, 21.2, -26.1, 7.0, 12.85, 0.85)
const bridgeRoof = clippedOutline(9.3, 25.0, -26.45, 7.9, 13.5, 1.2)
const bridgeCap = clippedOutline(9.3, 25.42, -26.45, 7.6, 13.17, 1.12)

function bridgePanels() {
  const windows = []
  for (const [face, count, start, end] of [
    [0, 5, 0.03, 0.97],
    [1, 1, 0.1, 0.9],
    [2, 3, 0.04, 0.63],
    [7, 1, 0.1, 0.9],
    [6, 3, 0.37, 0.96],
  ] as const) {
    const next = (face + 1) % bridgeBottom.length
    const a = bridgeBottom[face]!
    const b = bridgeBottom[next]!
    const dx = b[0] - a[0]
    const dz = b[2] - a[2]
    const width = Math.hypot(dx, dz)
    const point = (u: number, v: number): Point3 => {
      const c = bridgeRoof[face]!
      const d = bridgeRoof[next]!
      const bottom = a.map((value, axis) => value + (b[axis]! - value) * u)
      const top = c.map((value, axis) => value + (d[axis]! - value) * u)
      return [bottom[0]! + (top[0]! - bottom[0]!) * v + (dz / width) * 0.065, bottom[1]! + (top[1]! - bottom[1]!) * v, bottom[2]! + (top[2]! - bottom[2]!) * v - (dx / width) * 0.065]
    }
    for (let slot = 0; slot < count; slot++) {
      const step = (end - start) / count
      const left = start + (slot + 0.048) * step
      const right = start + (slot + 0.952) * step
      windows.push(quadSurface(point(left, 0.54), point(left, 0.86), point(right, 0.86), point(right, 0.54)))
    }
  }
  return joinOpeningParts(windows)
}

const island = joinOpeningParts([
  loft([clippedOutline(9.7, 13.12, -19, 8.6, 27, 1.28), clippedOutline(9.7, 20.0, -19, 8.6, 27, 1.28), clippedOutline(9.65, 21.5, -19, 7.85, 25.6, 1.32)]),
  loft([bridgeBottom, bridgeRoof, bridgeCap]),
  bevelBox([9.85, 23.4, -11.3], [5.65, 4.8, 10.1], 0.38),
  bevelBox([9.65, 27.2, -18.8], [5.1, 3.8, 8.5], 0.52),
  bevelBox([9.95, 28, -10.2], [3.1, 8.0, 4.8], 0.24),
  bevelBox([9.4, 37.25, -17.9], [5.35, 0.48, 2.7], 0.12),
])

const islandHardware = joinOpeningParts([
  strut([9.55, 28.2, -18.45], [9.55, 42, -18.45], 0.42, 0.2, 9),
  strut([9.55, 41.6, -18.45], [9.55, 48.2, -18.45], 0.13, 0.06),
  strut([7.55, 28.2, -21.5], [9.55, 37.4, -18.45], 0.24, 0.15),
  strut([11.62, 28.5, -15.6], [9.55, 37.4, -18.45], 0.23, 0.13),
  strut([5.4, 40.45, -18.45], [13.7, 40.45, -18.45], 0.25, 0.25, 6),
  strut([6.7, 44.0, -18.45], [12.35, 44.0, -18.45], 0.16, 0.12, 6),
  strut([8.1, 31.4, -10.45], [8.1, 38.5, -10.45], 0.16, 0.085),
  new BoxGeometry(2.52, 0.24, 4.05).translate(9.95, 32.02, -10.2),
  // Recessed faces for the dark grilles on both sides of the island.
  ...[-1, 1].flatMap((side) => [-15.2, -12.7, -10.2].map((z) => new BoxGeometry(0.1, 0.75, 1.6).translate(9.7 + side * 4.3, 18.15, z))),
])

const edges = joinOpeningParts([-1, 1].flatMap((side) => [-75, -35, -12, 12, 78, 115].flatMap((z) => [new BoxGeometry(0.32, 0.46, 5.3).translate(side * 15.3, 12.35, z), new BoxGeometry(0.28, 0.46, 0.85).translate(side * 15.4, 12.69, z - 1.8), new BoxGeometry(0.28, 0.46, 0.85).translate(side * 15.4, 12.69, z + 1.8)])))

const marking = (width: number, length: number, x: number, z: number) => new PlaneGeometry(width, length).rotateX(-Math.PI / 2).translate(x, FLIGHT_DECK_TOP + 0.024, z)
const deckPaint = joinOpeningParts([
  ...Array.from({ length: 15 }, (_, index) => marking(0.55, 6.4, 0, -102 + index * 14.5)),
  ...[-66, 14, 82].map((z) => new RingGeometry(5.5, 5.9, 32).rotateX(-Math.PI / 2).translate(-4.2, FLIGHT_DECK_TOP + 0.024, z)),
  marking(12, 0.55, 0, -117),
  ...[-1, 1].flatMap((side) => [-77, -23, 29, 82, 114].map((z) => marking(0.24, 6.4, side * 14.95, z))),
])

export const WASP_GEOMETRY = {
  hull,
  deck,
  elevatorDecks,
  elevatorRims,
  sternRecess,
  island,
  islandHardware,
  edges,
  bridgeWindows: bridgePanels(),
  deckPaint,
}
