import type { XZPoint } from '../worldData'

import { PIPELINE_HARBOR_FUEL_TRUNK, POWER_LINES, RAIL_DEFINITIONS, ROAD_DEFINITIONS, SECURITY_FENCES } from '../stage2/stage2Data'
import { HARBOR_ACCESS } from '../stage10a/serviceSites'

type OpeningStyle = 'fuel' | 'road' | 'ammunition' | 'radar' | 'rail' | 'rack' | 'buried' | 'feeder' | 'courtyard'
type OpeningSpec = { id: string; route: string; anchor: XZPoint; width: number; style: OpeningStyle }
type BoundarySpec = { id: string; points: readonly XZPoint[]; separation: number; openings: readonly OpeningSpec[] }

const PATTERNS = [
  {
    id: 'fence_fuel_storage',
    points: SECURITY_FENCES[0],
    separation: 12,
    openings: [
      { id: 'gate_fuel_harbor_main', route: 'road_harbor_industrial_link', anchor: [-1445, 2814], width: 16, style: 'fuel' },
      { id: 'gate_fuel_ammunition_access', route: 'road_ammunition_access', anchor: [650, 1400], width: 14, style: 'road' },
      { id: 'gate_fuel_ridge_access', route: 'road_ridge_access', anchor: [650, 2825], width: 12, style: 'road' },
      { id: 'gate_fuel_eastern_trunk', route: 'road_eastern_trunk', anchor: [650, 1371], width: 18, style: 'road' },
      { id: 'penetration_fuel_product_pipeline', route: 'pipeline_harbor_fuel_trunk', anchor: [-1435, 2488], width: 22, style: 'rack' },
      { id: 'penetration_fuel_firewater_return', route: 'pipeline_harbor_firewater_return', anchor: [-1420, 1932], width: 8, style: 'buried' },
      { id: 'penetration_fuel_power_feeder', route: 'powerline_industrial_feeder', anchor: [371, 1250], width: 8, style: 'feeder' },
    ],
  },
  {
    id: 'fence_ammunition_storage',
    points: SECURITY_FENCES[1],
    separation: 18,
    openings: [
      { id: 'gate_ammunition_road_access', route: 'road_ammunition_access', anchor: [900, 1429], width: 14, style: 'ammunition' },
      { id: 'gate_ammunition_rail_siding', route: 'rail_ammunition_loading_siding', anchor: [1650, 1250], width: 12, style: 'rail' },
    ],
  },
  {
    id: 'fence_radar_hill',
    points: SECURITY_FENCES[2],
    separation: 0,
    openings: [
      { id: 'gate_radar_access', route: 'road_ridge_access', anchor: [2764, 3677], width: 12, style: 'radar' },
      { id: 'penetration_radar_power', route: 'powerline_radar_feeder', anchor: [3228, 3085], width: 8, style: 'feeder' },
    ],
  },
] as const satisfies readonly BoundarySpec[]

const COURTYARD_ROUTE = 'harbor-apron-access'
export const COURTYARD_ENTRY_FOOTPRINT: readonly XZPoint[] = [
  [-3110, 4400],
  [-3017, 4400],
  [-3017, 4477],
  [-3110, 4477],
]
export const RADAR_CABIN_FOOTPRINT: readonly XZPoint[] = [
  [2776, 3691],
  [2797, 3691],
  [2797, 3710],
  [2776, 3710],
]
export const HARBOR_FLAG_POLE = [-3024.1, 4419.2] as const
export const COURTYARD_FENCE_HEIGHT = 2.05
const YARD_FRONT = {
  id: 'harbor_service_entry_boundary',
  points: [
    [-3066, 4445],
    [-3020, 4445],
    [-3020, 4410],
    [-3026, 4410],
  ],
  separation: 0,
  openings: [
    { id: 'harbor_service_vehicle_entry', route: COURTYARD_ROUTE, anchor: [-3036, 4445], width: 9.4, style: 'courtyard' },
    { id: 'harbor_service_walk_entry', route: 'harbor-service-walk', anchor: [-3050, 4445], width: 3.1, style: 'courtyard' },
  ],
} as const satisfies BoundarySpec

export const COURTYARD_BACK: readonly XZPoint[] = [
  [-3107.8, 4418],
  [-3107.8, 4474.8],
  [-3041.8, 4474.8],
  [-3041.8, 4469],
]

const paths = new Map<string, { limit: number; points: readonly XZPoint[] }>([
  ...ROAD_DEFINITIONS.map((r) => [r.id, { limit: r.widthM, points: r.points }] as const),
  ['rail_ammunition_loading_siding', { limit: 7, points: RAIL_DEFINITIONS[1].points }],
  ['pipeline_harbor_fuel_trunk', { limit: 18, points: PIPELINE_HARBOR_FUEL_TRUNK }],
  // The authored buried return has a surface marker and no mounted pipe run.
  [
    'pipeline_harbor_firewater_return',
    {
      limit: 0,
      points: [
        [-2420, 3510],
        [-2100, 2850],
        [-1650, 2350],
        [-1220, 1570],
      ],
    },
  ],
  ['powerline_industrial_feeder', { limit: 5.8, points: POWER_LINES[0] }],
  ['powerline_radar_feeder', { limit: 5.8, points: POWER_LINES[2] }],
  [COURTYARD_ROUTE, { limit: 6.2, points: HARBOR_ACCESS }],
  [
    'harbor-service-walk',
    {
      limit: 2.2,
      points: [
        [-3049, 4436],
        [-3051, 4456],
      ],
    },
  ],
])

const sub = (a: XZPoint, b: XZPoint): XZPoint => [a[0] - b[0], a[1] - b[1]]
const cross = (a: XZPoint, b: XZPoint) => a[0] * b[1] - a[1] * b[0]
const dot = (a: XZPoint, b: XZPoint) => a[0] * b[0] + a[1] * b[1]
const length = (p: XZPoint) => Math.hypot(...p)
const unit = (p: XZPoint): XZPoint => [p[0] / length(p), p[1] / length(p)]
const left = (p: XZPoint): XZPoint => [-p[1], p[0]]
export const stepFrom = ([x, z]: XZPoint, [dx, dz]: XZPoint, d: number): XZPoint => [x + dx * d, z + dz * d]

function offsetClosed(points: readonly XZPoint[], offset: number) {
  const loop = points.slice(0, -1)
  const shifted = loop.map((p, index) => {
    const previous = loop[(index + loop.length - 1) % loop.length]!
    const next = loop[(index + 1) % loop.length]!
    const a = left(unit(sub(p, previous)))
    const b = left(unit(sub(next, p)))
    return stepFrom(p, [a[0] + b[0], a[1] + b[1]], offset / (1 + dot(a, b)))
  })
  return [...shifted, shifted[0]!]
}

type Crossing = {
  center: XZPoint
  edge: number
  station: number
  along: XZPoint
  routeAxis: XZPoint
  routeCrossingSine: number
  distanceFromAnchor: number
}

function crossings(row: readonly XZPoint[], corridor: readonly XZPoint[], anchor: XZPoint) {
  const hits: Crossing[] = []
  for (let i = 0; i < row.length - 1; i++) {
    const a = row[i]!
    const u = sub(row[i + 1]!, a)
    for (let j = 0; j < corridor.length - 1; j++) {
      const b = corridor[j]!
      const v = sub(corridor[j + 1]!, b)
      const det = cross(u, v)
      if (Math.abs(det) < 1e-7) continue
      const ab = sub(b, a)
      const t = cross(ab, v) / det
      const s = cross(ab, u) / det
      if (t < 0 || t > 1 || s < 0 || s > 1) continue
      const center = stepFrom(a, u, t)
      hits.push({ center, edge: i, station: t * length(u), along: unit(u), routeAxis: unit(v), routeCrossingSine: Math.abs(det) / (length(u) * length(v)), distanceFromAnchor: length(sub(center, anchor)) })
    }
  }
  return hits
}

export const POST_EDGE_ALLOWANCE = 0.48

function locateOpening(row: readonly XZPoint[], spec: OpeningSpec) {
  const path = paths.get(spec.route)!
  const hit = crossings(row, path.points, spec.anchor).sort((a, b) => a.distanceFromAnchor - b.distanceFromAnchor)[0]
  if (!hit) throw new Error('Missing mounted crossing for ' + spec.id)
  const sweptWidth = path.limit / hit.routeCrossingSine
  // The measured opening is between the inner faces of both footings.
  const clearWidth = Math.max(spec.width, sweptWidth + 0.25)
  const cutWidth = clearWidth + 2 * POST_EDGE_ALLOWANCE
  return { ...spec, ...hit, corridorWidth: path.limit, sweptWidth, clearWidth, cutWidth }
}
export type FacilityOpening = ReturnType<typeof locateOpening>
export type FenceRun = { a: XZPoint; b: XZPoint; startsAtOpening: boolean; endsAtOpening: boolean }
type FacilityRow = { runs: FenceRun[]; openings: FacilityOpening[]; offset: number }

function fenceRow(points: readonly XZPoint[], specs: readonly OpeningSpec[], offset: number): FacilityRow {
  const openings = specs.map((spec) => locateOpening(points, spec))
  const runs: FenceRun[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!
    const delta = sub(points[i + 1]!, a)
    const axis = unit(delta)
    const extent = length(delta)
    const gaps = openings.filter((g) => g.edge === i).sort((a, b) => a.station - b.station)
    let from = 0
    for (const gap of gaps) {
      const start = gap.station - gap.cutWidth * 0.5
      if (start - from > 0.025) runs.push({ a: stepFrom(a, axis, from), b: stepFrom(a, axis, start), startsAtOpening: from > 0, endsAtOpening: true })
      from = Math.max(from, gap.station + gap.cutWidth * 0.5)
    }
    if (extent - from > 0.025) runs.push({ a: stepFrom(a, axis, from), b: points[i + 1]!, startsAtOpening: gaps.length > 0, endsAtOpening: false })
  }
  return { runs, openings, offset }
}

export function facilityBoundary(index: number) {
  const spec = PATTERNS[index]!
  const rows = spec.separation ? [-spec.separation / 2, spec.separation / 2].map((offset) => fenceRow(offsetClosed(spec.points, offset), spec.openings, offset)) : [fenceRow(spec.points, spec.openings, 0)]
  return { id: spec.id, path: spec.points, separation: spec.separation, authority: spec.openings, mounted: rows, reference: spec.openings.map((g) => locateOpening(spec.points, g)) }
}

export function serviceBoundary() {
  const front = fenceRow(YARD_FRONT.points, YARD_FRONT.openings, 0)
  const back = fenceRow(COURTYARD_BACK, [], 0)
  return { ...front, runs: [...front.runs, ...back.runs] }
}
