import { BoxGeometry } from 'three'

import type { Point3 } from './openingModelGeometry'

import { bevelBox, clippedOutline, joinOpeningParts, loft, strut } from './openingModelGeometry'

// Each station defines the center roof, chines and lower skin of the airframe.
const BODY_STATIONS = [
  // z, max half-width, roof y, belly y, width of the flat part of the roof
  [-7.8, 0.036, 0.118, 0.02, 0.012],
  [-7.45, 0.24, 0.227, -0.062, 0.1],
  [-6.5, 0.54, 0.464, -0.245, 0.24],
  [-5.38, 0.78, 0.624, -0.39, 0.34],
  [-4.42, 0.96, 0.726, -0.5, 0.44],
  [-3.36, 1.15, 0.865, -0.59, 0.56],
  [-2.25, 1.38, 0.981, -0.721, 0.66],
  [-1.19, 1.52, 1.039, -0.821, 0.865],
  [0.62, 1.57, 1.039, -0.829, 0.865],
  [1.88, 1.46, 0.958, -0.795, 0.72],
  [3.33, 1.28, 0.765, -0.69, 0.59],
  [4.85, 0.92, 0.645, -0.558, 0.44],
  [5.82, 0.65, 0.551, -0.481, 0.33],
  [6.62, 0.52, 0.523, -0.46, 0.25],
] as const

function bodyRing(station: (typeof BODY_STATIONS)[number]): Point3[] {
  const [z, width, top, bottom, roof] = station
  const height = top - bottom
  const right: Point3[] = [
    [roof, top, z],
    [width * 0.88, top - height * 0.19, z],
    [width, top - height * 0.45, z],
    [width * 0.82, bottom + height * 0.19, z],
    [width * 0.49, bottom, z],
  ]
  // Edge 0 is the roof. Leave it open where the lift-fan liner sits.
  return [
    [-roof, top, z],
    ...right,
    ...right
      .slice(1)
      .toReversed()
      .map(([x, y, z]): Point3 => [-x, y, z]),
  ]
}

const body = loft(BODY_STATIONS.map(bodyRing), { omit: (span, edge) => edge === 0 && BODY_STATIONS[span]![0] === -1.19 })

const wingStations = [
  // x, leading and trailing chord, upper and lower skin, center at the edge.
  [1.02, -2.75, 3.14, 0.59, -0.385, 0.045],
  [2.18, -1.67, 2.78, 0.414, -0.177, 0.07],
  [3.64, -0.87, 1.89, 0.225, -0.079, 0.068],
  [5.35, 0.29, 1.31, 0.092, -0.007, 0.043],
] as const

function wingRing(side: number, [x, front, back, top, bottom, edge]: (typeof wingStations)[number]): Point3[] {
  const chord = back - front
  return [
    [side * x, edge, front],
    [side * x, top, front + chord * 0.25],
    [side * x, top * 0.46 + edge * 0.54, front + chord * 0.7],
    [side * x, edge, back],
    [side * x, bottom, front + chord * 0.38],
  ]
}

const inlet = [
  [1.27, 0.38],
  [1.67, 0.49],
  [1.93, 0.14],
  [1.86, -0.36],
  [1.5, -0.51],
  [1.22, -0.23],
] as const
const duct = [
  [1.03, 0.53],
  [1.87, 0.59],
  [2.09, 0.18],
  [2.01, -0.35],
  [1.46, -0.59],
  [0.98, -0.33],
] as const
const join = [
  [1.03, 0.42],
  [1.96, 0.43],
  [2.11, 0.15],
  [2.01, -0.24],
  [1.44, -0.56],
  [1.03, -0.3],
] as const

function inletRings(side: number) {
  const station = (ring: readonly (readonly [number, number])[], z: number) => ring.map(([x, y]): Point3 => [side * x, y, z])
  const inner = inlet.map(([x, y]): Point3 => [side * (1.59 + (x - 1.59) * 0.74), y * 0.74, -3.26])
  const outer = station(inlet, -3.3)
  const throat = inner.map(([x, y]): Point3 => [x + 0.13 * side, y * 0.87, -2.67])
  return {
    lip: loft([inner, outer], { openStart: true, openEnd: true, inward: true }),
    shell: loft([outer, station(duct, -2.6), station(join, -0.91)], { openStart: true }),
    recess: loft([inner, throat], { openStart: true, inward: true }),
  }
}

function tailplane(side: number) {
  const ring = (x: number, leading: number, trailing: number, thickness: number): Point3[] => [
    [side * x, 0.06, leading],
    [side * x, 0.06 + thickness, leading + (trailing - leading) * 0.37],
    [side * x, 0.09, trailing],
    [side * x, 0.07 - thickness * 0.6, leading + (trailing - leading) * 0.52],
  ]
  return loft([ring(0.58, 3.35, 5.24, 0.19), ring(1.59, 3.73, 5.69, 0.13), ring(3.45, 4.58, 6.05, 0.026)])
}

function fin(side: number) {
  const ring = (x: number, y: number, z0: number, z1: number, thickness: number): Point3[] => [
    [side * x, y, z0],
    [side * (x + thickness), y, z0 + (z1 - z0) * 0.32],
    [side * x, y, z1],
    [side * (x - thickness), y, z0 + (z1 - z0) * 0.48],
  ]
  return loft([ring(1.31, 0.38, 2.87, 5.81, 0.21), ring(1.42, 0.77, 3.08, 5.72, 0.17), ring(1.89, 2.14, 3.9, 5.38, 0.066)])
}

const bothSides = [-1, 1] as const
const intakes = bothSides.map(inletRings)
const controlSurfaces = joinOpeningParts(bothSides.flatMap((side) => [tailplane(side), fin(side)]))
const skin = joinOpeningParts([body, ...bothSides.map((side) => loft(wingStations.map((station) => wingRing(side, station)))), ...intakes.flatMap(({ lip, shell }) => [lip, shell])])
const intakeRecesses = joinOpeningParts(intakes.map(({ recess }) => recess))

function canopyShape() {
  const stations = [
    [-5.42, 0.1, 0.61, 0.69],
    [-5.1, 0.31, 0.64, 1.03],
    [-4.65, 0.53, 0.686, 1.39],
    [-4.08, 0.69, 0.738, 1.604],
    [-3.51, 0.75, 0.79, 1.637],
    [-2.97, 0.65, 0.834, 1.48],
    [-2.43, 0.47, 0.88, 1.18],
    [-2.12, 0.25, 0.913, 0.988],
  ] as const
  const rings = stations.map(([z, width, base, top]) =>
    Array.from({ length: 13 }, (_, index): Point3 => {
      const angle = (index / 12) * Math.PI
      return [width * Math.cos(angle), base + (top - base) * Math.sin(angle), z]
    }),
  )
  return loft(rings, { smooth: true })
}

const FAN_SEGMENTS = 24
const fanRing = (radius: number, y: number, centerZ = -0.28) =>
  Array.from({ length: FAN_SEGMENTS }, (_, index): Point3 => {
    const angle = (index / FAN_SEGMENTS) * Math.PI * 2
    return [radius * Math.cos(angle), y, centerZ + radius * Math.sin(angle)]
  })
const fanOpening = fanRing(1, 1.039, 0).map(([x, y, z]): Point3 => {
  const corner = Math.max(Math.abs(x), Math.abs(z))
  return [(0.865 * x) / corner, y, -0.285 + (0.905 * z) / corner]
})
const fanRim = loft([fanRing(0.818, 0.964), fanOpening], { inward: true, openStart: true, openEnd: true })
const fanBay = loft([fanRing(0.809, 0.783), fanRing(0.818, 0.964)], { inward: true, openEnd: true })

function fanRotor() {
  const hub = strut([0, -0.087, 0], [0, 0.028, 0], 0.215, 0.164, 12)
  const blades = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2
    const p = (x: number, y: number, z: number): Point3 => [x * Math.cos(angle) - z * Math.sin(angle), y, z * Math.cos(angle) + x * Math.sin(angle)]
    return loft([
      [p(0.17, -0.027, -0.041), p(0.26, -0.027, -0.109), p(0.73, -0.027, 0.027), p(0.774, -0.027, 0.106), p(0.18, -0.027, 0.077)],
      [p(0.17, 0.018, -0.041), p(0.26, 0.018, -0.109), p(0.73, 0.018, 0.027), p(0.774, 0.018, 0.106), p(0.18, 0.018, 0.077)],
    ])
  })
  return joinOpeningParts([hub, ...blades])
}

const fanDoor = loft([clippedOutline(0, 0.008, -0.907, 1.67, 1.806, 0.1), clippedOutline(0, 0.039, -0.907, 1.72, 1.808, 0.1), clippedOutline(0, 0.1, -0.916, 1.58, 1.72, 0.11)])
const fanDoorRibs = joinOpeningParts([-0.49, 0.49].map((x) => new BoxGeometry(0.062, 0.022, 1.36).translate(x, 0.011, -0.91)))

function nozzleRing(z: number, radius: number, petal = 0) {
  return Array.from({ length: 16 }, (_, index): Point3 => {
    const angle = (index / 16) * Math.PI * 2
    const r = radius + (index % 2) * petal
    return [r * Math.cos(angle), r * Math.sin(angle), z]
  })
}

const nozzleOuter = loft([nozzleRing(0, 0.57), nozzleRing(0.23, 0.566), nozzleRing(0.32, 0.513), nozzleRing(0.67, 0.502), nozzleRing(0.77, 0.454, 0.022), nozzleRing(1.2, 0.43, 0.018)], { openStart: true, openEnd: true })
const nozzleInner = loft([nozzleRing(0.66, 0.32), nozzleRing(1.15, 0.35), nozzleRing(1.2, 0.43, 0.018)], { openEnd: true, inward: true })

const noseGear = joinOpeningParts([strut([0, 0, 0], [0, -0.78, 0], 0.088, 0.078), strut([0, -0.63, 0], [0, -1.38, 0], 0.052, 0.048), strut([0, -0.26, 0.25], [0, -0.89, 0.015], 0.034), strut([-0.091, -1.38, 0], [0.091, -1.38, 0], 0.165, 0.165, 10), strut([0.072, -1.03, 0.06], [0.083, -1.34, 0.064], 0.028, 0.037, 6)])

function mainGear(side: number) {
  return joinOpeningParts([
    strut([0, 0, 0], [side * 0.34, -0.88, 0], 0.103, 0.084),
    strut([side * 0.31, -0.8, 0], [side * 0.55, -1.36, 0], 0.059, 0.051),
    strut([side * 0.01, -0.18, 0.44], [side * 0.31, -0.82, 0], 0.046, 0.04),
    strut([side * 0.46, -1.36, 0], [side * 0.647, -1.36, 0], 0.193, 0.193, 12),
    strut([side * 0.41, -1.02, 0.076], [side * 0.54, -1.31, 0.084], 0.034, 0.025, 6),
  ])
}

export const F35_GEOMETRY = {
  skin,
  controlSurfaces,
  canopy: canopyShape(),
  intakeRecesses,
  fanRim,
  fanBay,
  fanDoor,
  fanDoorRibs,
  rotor: fanRotor(),
  nozzleOuter,
  nozzleInner,
  noseGear,
  portGear: mainGear(-1),
  starboardGear: mainGear(1),
  noseDoor: bevelBox([0, 0, 0], [0.36, 0.7, 0.06], 0.013),
  mainDoor: bevelBox([0, 0, 0], [0.46, 0.82, 0.06], 0.013),
}
