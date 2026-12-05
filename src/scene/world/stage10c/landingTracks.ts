import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three'

import type { LavWheelState } from '@/simulation/landingCraftTypes'

import { deriveLandingCraft } from '@/simulation/landingCraft'
import { LAV_DIMENSIONS, LAV_IDS, LCAC_IDS } from '@/simulation/landingCraftData'
import { deriveRuntimeLavPayload } from '@/simulation/lavAftermath'
import { deriveLavNearKinematics, lavDepartureAt } from '@/simulation/lavDeployment'

import { LANDING_SEA_LEVEL, LANDING_SITES, inLandingGrade } from '../landing/landingSiteData'
import { getLandingSupportHeight, landingCoastZ } from '../landing/landingTerrain'
import { ROAD_DEFINITIONS } from '../stage2/stage2Data'
import { distanceToPolyline } from '../stage2/terrainModel'

const SAMPLE_INTERVAL = 0.2
const TRACK_LIMIT_METERS = 118
const TRACK_LIFT = 0.014

type TrackSample = { x: number; z: number; time: number; travel: number; wet: number; packed: number; strength: number }
type TireRun = { samples: (TrackSample | null)[]; firstTravel: number | undefined }

const exitRoads = LANDING_SITES.map(({ roadId }) => ROAD_DEFINITIONS.find((road) => road.id === roadId)!)

function sampleContact(wheel: LavWheelState, time: number, group: number, run: TireRun): TrackSample | null {
  const { x, y, z } = wheel.contact
  if (wheel.surface !== 'ground' || y < LANDING_SEA_LEVEL + 0.04 || wheel.travelMeters <= 0) return null
  const road = exitRoads[group]!
  const roadDistance = distanceToPolyline(x, z, road.points)
  const onRoad = roadDistance <= road.widthM / 2 - LAV_DIMENSIONS.wheelWidth
  if (!onRoad && !inLandingGrade(x, z)) return null
  if (Math.abs(y - getLandingSupportHeight(x, z)) > 0.055) return null
  run.firstTravel ??= wheel.travelMeters
  const travel = wheel.travelMeters - run.firstTravel
  if (travel > TRACK_LIMIT_METERS) return null
  const shore = z - landingCoastZ(x)
  const wet = (1 - MathUtils.smoothstep(shore, 2, 24)) * (1 - MathUtils.smoothstep(y, 0.35, 2.6))
  return {
    x,
    z,
    time,
    travel,
    wet,
    packed: onRoad ? 1 - MathUtils.smoothstep(roadDistance, road.widthM * 0.21, road.widthM * 0.51) : 0,
    strength: (0.64 + 0.36 * wet) * (1 - MathUtils.smoothstep(travel, TRACK_LIMIT_METERS - 14, TRACK_LIMIT_METERS)),
  }
}

export function sampleLandingTracks(group: number) {
  const slot = 0
  const start = lavDepartureAt(group, slot)
  const craft = deriveLandingCraft(LCAC_IDS[group]!, 180)
  const id = LAV_IDS[group * 4]!
  const runs: TireRun[] = [
    { samples: [], firstTravel: undefined },
    { samples: [], firstTravel: undefined },
  ]
  // The leading axle lays the paired first-pass marks. The other axles
  // roll over the same lanes. Read the same near-craft and road solutions
  // that drive the mounted wheels, including the native T+180 handoff.
  for (let step = 0; step <= 240; step++) {
    const time = start + step * SAMPLE_INTERVAL
    const state = time <= 180 ? deriveLavNearKinematics(group, slot, time) : deriveRuntimeLavPayload(craft, id, slot, time)
    if ('wheelTravelMeters' in state && runs.every((run) => run.firstTravel !== undefined && state.wheelTravelMeters > run.firstTravel + TRACK_LIMIT_METERS + 4)) break
    for (const wheel of state.wheels) {
      if (wheel.axle !== 0) continue
      const run = runs[wheel.side === -1 ? 0 : 1]!
      run.samples.push(sampleContact(wheel, time, group, run))
    }
  }
  return runs.map((run) => run.samples)
}

export function createLandingTrackGeometry(group: number) {
  const geometry = new BufferGeometry()
  const positions: number[] = []
  const coordinates: number[] = []
  const history: number[] = []
  const indices: number[] = []
  let firstAt = Infinity
  for (const samples of sampleLandingTracks(group)) {
    let lastRow = -1
    for (const [i, point] of samples.entries()) {
      if (!point) {
        lastRow = -1
        continue
      }
      const before = samples[i - 1] ?? point
      const after = samples[i + 1] ?? point
      const dx = after.x - before.x,
        dz = after.z - before.z
      const length = Math.hypot(dx, dz)
      if (length <= 0.005) {
        lastRow = -1
        continue
      }
      const row = positions.length / 3
      for (const side of [-1, 0, 1]) {
        const width = LAV_DIMENSIONS.wheelWidth * 0.51 * side
        const x = point.x - (dz / length) * width
        const z = point.z + (dx / length) * width
        positions.push(x, getLandingSupportHeight(x, z) + TRACK_LIFT, z)
        coordinates.push(side, point.travel)
        // Reveal a fraction of a sample behind the wheel to stay causal
        // during interpolation through the ramp and road transitions.
        history.push(point.time + SAMPLE_INTERVAL, point.wet, point.strength, point.packed)
      }
      if (lastRow >= 0 && Math.hypot(point.x - before.x, point.z - before.z) < 1.35) {
        indices.push(lastRow, lastRow + 1, row, lastRow + 1, row + 1, row, lastRow + 1, lastRow + 2, row + 1, lastRow + 2, row + 2, row + 1)
        firstAt = Math.min(firstAt, before.time + SAMPLE_INTERVAL)
      }
      lastRow = row
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(coordinates, 2))
  geometry.setAttribute('trackHistory', new Float32BufferAttribute(history, 4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return { geometry, firstAt }
}
