import type { XZPoint } from '@/scene/world/worldData'
import type { RuntimeWorldState } from '@/simulation/runtime'
import type { Pose3, Vector3 } from '@/simulation/types'

import { periodicAngle } from '@/scene/effects/aftermath/effectClocks'
import { AMMUNITION_EFFECT_POSITIONS, AMMUNITION_PRIMARY_EFFECT_POSITION } from '@/scene/effects/stage3/effectAnchors'
import { AMMUNITION_PRIMARY_TIME_SECONDS, createGroundFires } from '@/scene/effects/stage3/effectMath'
import { resolveStage4AFuelEventPosition, sampleStage4AFuelFireIntensity, STAGE4A_FUEL_ESCALATION_SCHEDULE, STAGE4A_FUEL_POOL_FIRE_SCHEDULE } from '@/scene/effects/stage4a/fuelDisasterMath'
import { HARBOR_FEATURES, REGION_BOUNDARIES } from '@/scene/world/stage2/stage2Data'
import { distanceToPolyline, getTerrainHeight, pointInPolygon } from '@/scene/world/stage2/terrainModel'
import { MEAN_SEA_LEVEL, sampleWaterRegion } from '@/scene/world/stage4c/coastalWater'
import { eastSurfXZ, sampleSurf, SURF_SITES } from '@/scene/world/stage8b/surf'
import { CREEK_HEAD_Z, CREEK_OUTLET, creekSection } from '@/scene/world/stage10a/coastalCreek'
import { COURTYARD_ENTRY_FOOTPRINT } from '@/scene/world/stage10d/boundaryLayout'
import { MAINLAND_POLYGON_XZ } from '@/scene/world/worldData'
import { clamp, smoothstep, transformLocalOffsetByPose } from '@/simulation/math'

import type { LoopTarget } from './loopTargets'
import type { ListenerPose } from './propagation'

import { BLAST_SOUNDS, type SoundPoint } from './blastEvents'
import { localMix, loopLayer, loopTarget, nearestPoint } from './loopTargets'

const close = (outline: readonly XZPoint[]) => [...outline, outline[0]!]
const waterline = (outline: readonly XZPoint[]): SoundPoint[] => close(outline).map(([x, z]) => [x, MEAN_SEA_LEVEL, z])
const coast = close(MAINLAND_POLYGON_XZ)
const berthLines = [[HARBOR_FEATURES.breakwaters[0], HARBOR_FEATURES.piers[0], HARBOR_FEATURES.piers[1]].map(({ points }) => waterline(points)), [HARBOR_FEATURES.breakwaters[1], HARBOR_FEATURES.piers[2], ...HARBOR_FEATURES.jetties].map(({ points }) => waterline(points))]
const shelters = [COURTYARD_ENTRY_FOOTPRINT, ...HARBOR_FEATURES.warehouses.map(({ points }) => points), HARBOR_FEATURES.electricalServiceFacility.points]
const shelterBounds = shelters.map(close)
const radarBoundary = close(REGION_BOUNDARIES.radarHill)
const creek = Array.from({ length: 113 }, (_, index): SoundPoint => {
  const z = CREEK_OUTLET[1] + ((CREEK_HEAD_Z - CREEK_OUTLET[1]) * index) / 112
  const section = creekSection(z)
  return [section.x, section.water, z]
})

function waterAndWind(time: number, pose: ListenerPose): LoopTarget[] {
  const [x, y, z] = pose.position
  const region = sampleWaterRegion(x, z)
  const ground = getTerrainHeight(x, z)
  const coastDistance = distanceToPolyline(x, z, coast)
  const signedCoast = pointInPolygon(x, z, MAINLAND_POLYGON_XZ) ? -coastDistance : coastDistance
  const fringe = 0.24 * (1 - smoothstep(20, 920, -signedCoast))
  const offshore = Math.max(fringe, smoothstep(-70, 170, signedCoast)) * (1 - 0.81 * region.harbor) * (1 - 0.53 * region.shallow)
  const lowAltitude = 1 - smoothstep(60, 2200, Math.abs(y - MEAN_SEA_LEVEL))

  const cover = Math.max(...shelters.map((shape, index) => (pointInPolygon(x, z, shape) ? 1 : 1 - smoothstep(10, 225, distanceToPolyline(x, z, shelterBounds[index]!)))))
  const localCover = cover * (1 - smoothstep(16, 130, y - ground))
  const shelter = Math.max(localCover, region.harbor * 0.57)
  const sea = loopTarget('open-water', 0, [loopLayer('sea', 0.187 * offshore * lowAltitude * (1 - 0.84 * localCover), 570 + 1750 * offshore * lowAltitude)])
  const ridgeDistance = pointInPolygon(x, z, REGION_BOUNDARIES.radarHill) ? 0 : distanceToPolyline(x, z, radarBoundary)
  const ridge = (1 - smoothstep(0, 650, ridgeDistance)) * smoothstep(70, 240, ground)
  const elevation = smoothstep(12, 280, y - ground)
  const gust = 0.85 + 0.15 * Math.sin(periodicAngle(time, 0.74, x * 0.0009 + z * 0.0016))
  const exposure = Math.max(ridge, offshore * 0.57, elevation * 0.68)
  const wind = loopTarget('wind', 0, [loopLayer('wind', (0.036 + 0.067 * exposure) * gust * (1 - 0.8 * shelter), 725 + 1800 * exposure * (1 - shelter))])
  const result = [sea, wind]

  for (const [index, lines] of berthLines.entries()) {
    const mix = localMix(pose, nearestPoint(pose.position, lines), 1450, 210, 0.66)
    const wash = 0.88 + 0.12 * Math.sin(periodicAngle(time, 1.1 + 0.3 * index, x * 0.003 + z * 0.002))
    result.push(loopTarget(`harbor-edge-${index + 1}`, mix.pan, [loopLayer('harbor', 0.16 * mix.gain * wash * (1 - 0.88 * localCover), 610 + mix.tone * (2850 - 1650 * localCover))]))
  }

  for (const site of ['west', 'pocket', 'frontage'] as const) {
    const { minX, maxX } = SURF_SITES[site]
    const u = clamp((x - minX) / (maxX - minX), 0.06, 0.94)
    const wave = sampleSurf(u, time, site)
    const [sx, sz] = eastSurfXZ(u, wave.front, site)
    const mix = localMix(pose, [sx, MEAN_SEA_LEVEL, sz], 265, 51, 0.72)
    const retreat = wave.wash * smoothstep(0.67, 0.8, wave.phase)
    const weight = site === 'frontage' ? 0.72 : 1
    result.push(loopTarget(`surf-${site}`, mix.pan, [loopLayer('surf-body', weight * mix.gain * (0.019 + 0.13 * wave.swell + 0.14 * wave.breaking), 380 + mix.tone * 1380), loopLayer('surf-foam', weight * mix.gain * (0.25 * wave.breaking + 0.17 * wave.wash - 0.11 * retreat), 595 + mix.tone * (3500 + 670 * retreat))]))
  }

  if (x > 2580 && x < 3120 && z > CREEK_OUTLET[1] - 165 && z < CREEK_HEAD_Z + 165) {
    const section = nearestPoint(pose.position, [creek])
    const mix = localMix(pose, section, 165, 29, 0.8)
    const tidal = 1 - smoothstep(0, 47, section[2] - CREEK_OUTLET[1])
    result.push(loopTarget('west-bluff-creek', mix.pan, [loopLayer('creek', 0.38 * mix.gain * (1 - 0.35 * tidal), 1100 + mix.tone * (4700 - 2000 * tidal))]))
  }
  return result
}

const fuelFires = [
  ...STAGE4A_FUEL_ESCALATION_SCHEDULE.map((event, index) => {
    const groundFire = event.kind === 'hero-cascade' || event.kind === 'bund-pool-ignition'
    const [x, z] = event.positionXZ
    return {
      id: event.id,
      at: event.atSeconds + (event.kind === 'hero-cascade' ? 0.25 : 0.12),
      phase: index * 1.47 + 0.35,
      position: groundFire ? ([x, getTerrainHeight(x, z), z] satisfies SoundPoint) : resolveStage4AFuelEventPosition(event, getTerrainHeight),
      scale: event.fireScale,
    }
  }),
  ...STAGE4A_FUEL_POOL_FIRE_SCHEDULE.map(({ igniteAtSeconds, phase, positionXZ: [x, z], scale }, index) => ({
    id: `central-bund-pool-fire-${index + 1}`,
    at: igniteAtSeconds,
    phase,
    position: [x, getTerrainHeight(x, z), z] satisfies SoundPoint,
    scale,
  })),
]
const ammoFires = createGroundFires('52730:compound', 8, 92).map((fire, index) => {
  const pos = AMMUNITION_EFFECT_POSITIONS[index]
  const x = pos?.[0] ?? AMMUNITION_PRIMARY_EFFECT_POSITION[0] + fire.offset[0]
  const z = pos?.[2] ?? AMMUNITION_PRIMARY_EFFECT_POSITION[2] + fire.offset[2]
  return { ...fire, position: pos ?? ([x, getTerrainHeight(x, z), z] satisfies SoundPoint) }
})
const anchor = (id: string) => BLAST_SOUNDS.find((event) => event.id === id)!
const point = ({ x, y, z }: Vector3): SoundPoint => [x, y, z]
const offset = (pose: Pose3, local: Vector3) => point(transformLocalOffsetByPose(pose, local))

function addFires(result: LoopTarget[], world: RuntimeWorldState, pose: ListenerPose) {
  const time = world.timeSeconds
  const add = (id: string, position: SoundPoint, power: number, reach = 185, steadyPower = power) => {
    if (power <= 0) return
    const mix = localMix(pose, position, reach, 42)
    if (mix.gain > 0) result.push({ ...loopTarget(`fire:${id}`, mix.pan, [loopLayer('fire', power * mix.gain, 520 + mix.tone * 4600)]), priority: steadyPower * mix.gain })
  }
  const afterIgnition = (at: number) => smoothstep(0, 0.65, time - at)
  for (const fire of fuelFires) {
    if (time < fire.at) continue
    const age = time - fire.at
    const intensity = time <= 180 ? sampleStage4AFuelFireIntensity(fire.at, time, fire.phase) : 0.82 + 0.1 * Math.sin(periodicAngle(age, 4.7, fire.phase)) + 0.04 * Math.sin(periodicAngle(age, 8.9, fire.phase * 0.37))
    const level = (1 - 0.36 * smoothstep(8, 46, age)) * (0.037 + 0.02 * fire.scale)
    add(fire.id, fire.position, intensity * level, 225, 0.82 * level * afterIgnition(fire.at))
  }
  const { harbor, talwar, molniya, industrial } = world.stage3
  if (industrial.ammunitionPrimary.reached) {
    ammoFires.forEach((fire, i) => add(`ammunition-${i + 1}`, fire.position, 0.046 * afterIgnition(AMMUNITION_PRIMARY_TIME_SECONDS + fire.delaySeconds)))
  }
  const impacts = [
    ['radar_hill_near_hit', world.persistent.radarHillLocalFire, 0.32],
    ['pantsir_01_destroyed', world.persistent.pantsirFire, 0.32],
    ['primary_radar_disabled', world.persistent.primaryRadarLocalFire, 0.32],
    ['harbor_first_hit', harbor.firstStrikeDamage, 0.18],
  ] as const
  for (const [id, active, delay] of impacts) {
    if (!active) continue
    const mount = anchor(id)
    add(id, mount.position, 0.075 * afterIgnition(mount.atSeconds + delay))
  }
  if (talwar.firstHit) add('talwar-deck', offset(talwar.pose, { x: 0, y: 4.4, z: -31 }), 0.079 * afterIgnition(anchor('talwar_first_hit').atSeconds + 0.22))
  if (talwar.secondHit) add('talwar-hangar', offset(talwar.pose, { x: 0, y: 9.1, z: 30 }), 0.084 * afterIgnition(anchor('talwar_second_hit').atSeconds + 0.22))
  if (harbor.surfaceFuelFireVisible) {
    const { x, z } = talwar.fuelLeakOrigin
    const radius = harbor.fuelSheenProgress * 170
    add('harbor-surface', [x - radius * 0.22, 0.2, z + radius * 0.08], 0.065 * harbor.surfaceFuelFireIntensity * afterIgnition(anchor('talwar_second_hit').atSeconds + 0.15))
  }
  const molniyaEnd = world.runtime.survivors?.molniya.emissionEndSeconds ?? Infinity
  if (molniya.damaged) add('molniya', offset(molniya.pose, { x: -3, y: 4.1, z: 10 }), 0.061 * afterIgnition(anchor('molniya_fragment_damage').atSeconds + 0.18) * (1 - smoothstep(molniyaEnd, molniyaEnd + 1.5, time)))
  const { destruction } = world.secondaryPantsir
  add('secondary-pantsir', point(destruction.impactPosition), 0.068 * destruction.fireIntensity)
  const btr = world.stage4b.btrGroup.vehicles.defender_btr_01
  const armor = world.stage4b.t72Group.vehicles.defender_t72_01
  if (btr.damage) add('btr-wreck', offset(btr.pose, { x: 0.48, y: 0.45, z: -0.38 }), 0.065 * btr.damage.localFireIntensity)
  if (armor.damage) add('armor-wreck', offset(armor.pose, { x: 0.45, y: 1.05, z: 2.05 }), 0.069 * armor.damage.localFireIntensity)
}

export function environmentTargets(world: RuntimeWorldState, pose: ListenerPose) {
  const result = waterAndWind(world.timeSeconds, pose)
  addFires(result, world, pose)
  return result
}
