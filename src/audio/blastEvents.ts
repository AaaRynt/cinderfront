import type { Vector3 } from '@/simulation/types'

import { AMMUNITION_EFFECT_POSITIONS, AMMUNITION_PRIMARY_EFFECT_POSITION } from '@/scene/effects/stage3/effectAnchors'
import { AMMUNITION_PRIMARY_TIME_SECONDS, AMMUNITION_SECONDARY_OFFSETS_SECONDS } from '@/scene/effects/stage3/effectMath'
import { resolveStage4AFuelEventPosition, STAGE4A_FUEL_ESCALATION_SCHEDULE } from '@/scene/effects/stage4a/fuelDisasterMath'
import { AMMUNITION_BUNKERS } from '@/scene/world/stage2/stage2Data'
import { getTerrainHeight } from '@/scene/world/stage2/terrainModel'
import { HARBOR_WAREHOUSE_POSITIONS } from '@/scene/world/worldData'
import { deriveBtr80GroupState, deriveT72GroupState } from '@/simulation/groundVehicles'
import { transformLocalOffsetByPose } from '@/simulation/math'
import { deriveSecondaryPantsirState } from '@/simulation/secondaryPantsir'
import { AMMUNITION_COOKOFF_SCHEDULE, deriveMolniyaState } from '@/simulation/stage3'
import { deriveSu30AircraftState } from '@/simulation/su30Reinforcement'
import { SUPPORT_BRIDGE_POSITION } from '@/simulation/supportConvoy'
import { SIMULATION_EVENTS } from '@/simulation/timeline'
import { AIR_GROUND_STRIKES } from '@/simulation/weapons'

export type SoundFamily = 'fuel-cascade' | 'fuel-burst' | 'ammo-main' | 'cookoff' | 'ship' | 'ground' | 'armor'
export type SoundPoint = readonly [x: number, y: number, z: number]
export interface BlastSound {
  readonly id: string
  readonly atSeconds: number
  readonly position: SoundPoint
  readonly family: SoundFamily
  readonly salience: number
}

const point = ({ x, y, z }: Vector3): SoundPoint => [x, y, z]
const raise = ([x, y, z]: SoundPoint, height: number): SoundPoint => [x, y + height, z]
const at = (id: (typeof SIMULATION_EVENTS)[number]['id']) => SIMULATION_EVENTS.find((event) => event.id === id)!.atSeconds

// The Stage 4A foreground effects own these impulses. Their guided bombs and
// phase entries describe the same occurrences and share these identities.
const fuelIdentities: Readonly<Partial<Record<string, string>>> = {
  'pipeline-initial-strike': 'industrial_pipeline_hit',
  'tank-05-direct-hit': 'fuel_tank_initial_hit',
  'central-bund-hero-cascade': 'fuel_storage_cascade',
}

const fuelSounds: BlastSound[] = STAGE4A_FUEL_ESCALATION_SCHEDULE.map((burst) => ({
  id: fuelIdentities[burst.id] ?? burst.id,
  atSeconds: burst.atSeconds,
  position: resolveStage4AFuelEventPosition(burst, getTerrainHeight),
  family: burst.kind === 'hero-cascade' ? 'fuel-cascade' : 'fuel-burst',
  salience: burst.kind === 'hero-cascade' ? 1 : 0.26 + burst.burstRadiusM / 105,
}))

const warehouse = HARBOR_WAREHOUSE_POSITIONS[0]
const hits: BlastSound[] = AIR_GROUND_STRIKES.filter(({ id }) => !fuelSounds.some((sound) => sound.id === id)).map(({ id, impactAtSeconds, targetPosition }) => {
  const ship = id === 'talwar_first_hit' || id === 'talwar_second_hit'
  let position = point(targetPosition)
  if (id === 'harbor_first_hit') position = [warehouse.centerXZ[0], warehouse.terrainY + warehouse.heightM, warehouse.centerXZ[1]]
  if (id === 't72_lead_destroyed') {
    const lead = deriveT72GroupState(impactAtSeconds).vehicles.defender_t72_01
    position = point(transformLocalOffsetByPose(lead.pose, { x: 0.12, y: 0.38, z: -0.25 }))
  }
  return { id, atSeconds: impactAtSeconds, position, family: ship ? 'ship' : id === 'pantsir_01_destroyed' || id === 't72_lead_destroyed' ? 'armor' : 'ground', salience: ship ? 0.77 : id === 'radar_hill_near_hit' ? 0.53 : 0.74 }
})

const ammunition: BlastSound[] = AMMUNITION_COOKOFF_SCHEDULE.map((pulse) => {
  const i = AMMUNITION_BUNKERS.findIndex((bunker) => bunker.id === pulse.targetId)
  // CookoffBurstPool mounts each fireball core above its bunker anchor.
  return { id: pulse.id, atSeconds: pulse.atSeconds, position: raise(AMMUNITION_EFFECT_POSITIONS[i] ?? point(pulse.position), (9 + pulse.strength * 9) * 0.2), family: 'cookoff', salience: 0.29 + pulse.strength * 0.33 }
})
ammunition.push({ id: 'ammunition_storage_primary_detonation', atSeconds: AMMUNITION_PRIMARY_TIME_SECONDS, position: AMMUNITION_PRIMARY_EFFECT_POSITION, family: 'ammo-main', salience: 1 })
for (const [i, offset] of AMMUNITION_SECONDARY_OFFSETS_SECONDS.entries()) {
  ammunition.push({ id: `ammo-afterburst-${i + 1}`, atSeconds: AMMUNITION_PRIMARY_TIME_SECONDS + offset, position: raise(AMMUNITION_EFFECT_POSITIONS[i + 1]!, (18 + i * 3) * 0.2), family: 'cookoff', salience: 0.64 - i * 0.06 })
}

const bridge = SUPPORT_BRIDGE_POSITION
const secondaryHit = at('pantsir_02_destroyed')
const molniyaHit = at('molniya_fragment_damage')
const btrHit = at('btr_01_disabled')
const su30Hit = at('su30_01_damaged')
const localImpacts: BlastSound[] = [
  { id: 'pantsir_02_destroyed', atSeconds: secondaryHit, position: point(deriveSecondaryPantsirState(secondaryHit).destruction.impactPosition), family: 'armor', salience: 0.7 },
  { id: 'rescue_route_secondary_hit', atSeconds: at('rescue_route_secondary_hit'), position: [bridge.x + 12, bridge.y + 2, bridge.z + 5], family: 'ground', salience: 0.73 },
  { id: 'molniya_fragment_damage', atSeconds: molniyaHit, position: point(transformLocalOffsetByPose(deriveMolniyaState(molniyaHit).pose, { x: -3, y: 4.1, z: 10 })), family: 'ship', salience: 0.46 },
  { id: 'btr_01_disabled', atSeconds: btrHit, position: point(transformLocalOffsetByPose(deriveBtr80GroupState(btrHit).vehicles.defender_btr_01.pose, { x: 0.35, y: 0.15, z: -0.25 })), family: 'armor', salience: 0.59 },
  { id: 'su30_01_damaged', atSeconds: su30Hit, position: point(deriveSu30AircraftState('defender_su30_01', su30Hit).damage.anchor), family: 'armor', salience: 0.43 },
]

export const BLAST_SOUNDS: readonly BlastSound[] = Object.freeze([...fuelSounds, ...hits, ...ammunition, ...localImpacts].sort((a, b) => a.atSeconds - b.atSeconds))
