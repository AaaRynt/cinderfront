import type { CameraPreset } from '@/scene/camera/cameraStore'
import type { XZPoint } from '@/scene/world/worldData'
import type { SimulationEvent } from '@/simulation/types'

import { AMMUNITION_PRIMARY_EFFECT_POSITION } from '@/scene/effects/stage3/effectAnchors'
import { STAGE4A_FUEL_ESCALATION_SCHEDULE } from '@/scene/effects/stage4a/fuelDisasterMath'
import { LANDING_SITES } from '@/scene/world/landing/landingSiteData'
import { INDUSTRIAL_FEATURES, REGION_BOUNDARIES } from '@/scene/world/stage2/stage2Data'
import { AAA_SITE, HARBOR_WAREHOUSE_POSITIONS, RADAR_SEARCH_SITE, RADAR_TRACKING_SITE, SAM_PAD_POSITIONS, WASP_ANCHOR } from '@/scene/world/worldData'
import { deriveAircraftState, deriveWaspState } from '@/simulation/derive'
import { deriveBtr80GroupState, deriveT72GroupState } from '@/simulation/groundVehicles'
import { deriveLandingCraft } from '@/simulation/landingCraft'
import { LCAC_IDS } from '@/simulation/landingCraftData'
import { deriveSecondaryPantsirState } from '@/simulation/secondaryPantsir'
import { deriveMolniyaState, deriveTalwarState } from '@/simulation/stage3'
import { deriveSu30AircraftState } from '@/simulation/su30Reinforcement'
import { deriveSupportConvoyState, SUPPORT_BRIDGE_POSITION } from '@/simulation/supportConvoy'
import { hasReachedEvent, SIMULATION_EVENTS } from '@/simulation/timeline'
import { AIR_GROUND_STRIKE_BY_ID } from '@/simulation/weapons'

import { EVENT_LABELS } from './eventLabels'
import { convoyCenter, poseXZ, positionXZ } from './mapPositions'

export type ObservationEventId = SimulationEvent['id']

type Region = { outline: readonly XZPoint[] } | { center: XZPoint; radiusX: number; radiusZ: number }
export type EventAnchor = { kind: 'point'; position: XZPoint } | { kind: 'region'; region: Region }
interface EventPlace {
  readonly name: string
  readonly preset?: CameraPreset
  readonly anchor?: (time: number) => EventAnchor
}

function point(name: string, preset: CameraPreset, position: XZPoint | ((time: number) => XZPoint)): EventPlace {
  return { name, preset, anchor: (time) => ({ kind: 'point', position: typeof position === 'function' ? position(time) : position }) }
}

function region(name: string, preset: CameraPreset, area: Region): EventPlace {
  return { name, preset, anchor: () => ({ kind: 'region', region: area }) }
}

const fuel = (id: string) => STAGE4A_FUEL_ESCALATION_SCHEDULE.find((effect) => effect.id === id)!.positionXZ
const convoyAt = (time: number) => convoyCenter(deriveSupportConvoyState(time).convoy)
const talwarAt = (time: number) => poseXZ(deriveTalwarState(time).pose.position)
const molniyaAt = (time: number) => poseXZ(deriveMolniyaState(time).pose.position)
const corridor = { outline: REGION_BOUNDARIES.convoyCorridor }
const beachhead = { outline: REGION_BOUNDARIES.remoteBeachhead }

// Each pin follows an authored feature or one historical sample of a mounted
// actor. Events spread across a district are represented by their footprint.
const PLACES: Readonly<Record<ObservationEventId, EventPlace | null>> = {
  scenario_begin: region('Offshore reserve', 'wasp', { center: WASP_ANCHOR.reserveCenterXZ, radiusX: WASP_ANCHOR.reserveRadiusXM, radiusZ: WASP_ANCHOR.reserveRadiusZM }),
  wasp_offshore_underway: point('Wasp at patrol start', 'wasp', (time) => poseXZ(deriveWaspState(time).pose.position)),
  f35_01_launch: point('F-35B 01 on Wasp', 'f35-01', (time) => poseXZ(deriveAircraftState('attacker_f35_01', time).pose.position)),
  f35_02_launch: point('F-35B 02 on Wasp', 'f35-02', (time) => poseXZ(deriveAircraftState('attacker_f35_02', time).pose.position)),
  radar_alert: point('Search radar', 'search-radar', positionXZ(RADAR_SEARCH_SITE.position)),
  air_defense_tracking: point('Radar Hill tracking site', 'radar-hill', positionXZ(RADAR_TRACKING_SITE.position)),
  pantsir_01_engage: point('Primary Pantsir platform', 'radar-hill', positionXZ(SAM_PAD_POSITIONS[0].position)),
  fixed_air_defense_engage: point('Fixed air-defense site', 'radar-hill', positionXZ(AAA_SITE.position)),
  radar_hill_near_hit: point('SAM battery area', 'radar-hill', poseXZ(AIR_GROUND_STRIKE_BY_ID.radar_hill_near_hit.targetPosition)),
  pantsir_01_destroyed: point('Primary Pantsir impact', 'radar-hill', poseXZ(AIR_GROUND_STRIKE_BY_ID.pantsir_01_destroyed.targetPosition)),
  primary_radar_disabled: point('Search radar impact', 'search-radar', poseXZ(AIR_GROUND_STRIKE_BY_ID.primary_radar_disabled.targetPosition)),
  harbor_first_hit: point('Harbor warehouse', 'harbor', HARBOR_WAREHOUSE_POSITIONS[0].centerXZ),
  f35_02_harbor_ingress: region('Harbor District', 'f35-02', { outline: REGION_BOUNDARIES.harborDistrict }),
  molniya_departure: point('Molniya at departure', 'molniya', molniyaAt),
  talwar_first_hit: point('Talwar first impact', 'talwar', poseXZ(AIR_GROUND_STRIKE_BY_ID.talwar_first_hit.targetPosition)),
  industrial_pipeline_hit: point('Harbor–fuel pipeline', 'fuel-storage', fuel('pipeline-initial-strike')),
  fuel_tank_initial_hit: point('Fuel tank 05', 'fuel-storage', fuel('tank-05-direct-hit')),
  fuel_storage_cascade: point('Fuel storage central bund', 'fuel-shock', fuel('central-bund-hero-cascade')),
  fuel_shock_environment_response: region('Fuel storage compound', 'fuel-shock', { outline: INDUSTRIAL_FEATURES.fuelCompound }),
  industrial_blackout: region('Storage District', 'industrial', { outline: REGION_BOUNDARIES.storageDistrict }),
  talwar_fuel_leak: point('Talwar fuel leak', 'talwar', (time) => poseXZ(deriveTalwarState(time).fuelLeakOrigin)),
  talwar_second_hit: point('Talwar second impact', 'talwar', poseXZ(AIR_GROUND_STRIKE_BY_ID.talwar_second_hit.targetPosition)),
  ammunition_cookoff_begin: region('Ammunition compound', 'ammunition', { outline: INDUSTRIAL_FEATURES.ammunitionCompound }),
  molniya_fragment_damage: point('Molniya at impact', 'molniya', molniyaAt),
  ammunition_storage_primary_detonation: point('Ammunition bunker 04', 'ammunition', positionXZ(AMMUNITION_PRIMARY_EFFECT_POSITION)),
  btr_01_disabled: point('BTR-80 01 at impact', 'btr', (time) => poseXZ(deriveBtr80GroupState(time).vehicles.defender_btr_01.pose.position)),
  btr_survivors_fallback: region('Convoy Corridor', 'btr', corridor),
  defender_armored_reinforcement_move: region('Convoy Corridor', 't72', corridor),
  t72_lead_destroyed: point('Lead T-72B at impact', 't72', (time) => poseXZ(deriveT72GroupState(time).vehicles.defender_t72_01.pose.position)),
  t72_survivors_withdraw: region('Convoy Corridor', 't72', corridor),
  talwar_severe_list: point('Talwar berth', 'talwar', talwarAt),
  molniya_open_water: point('Molniya in open water', 'molniya', molniyaAt),
  su30_reinforcement_entry: { name: 'Northeast air entry', preset: 'su30' },
  su30_01_damaged: point('Su-30 01 damage', 'su30', (time) => poseXZ(deriveSu30AircraftState('defender_su30_01', time).damage.anchor)),
  su30_02_cover_withdrawal: point('Su-30 02 during withdrawal', 'su30', (time) => poseXZ(deriveSu30AircraftState('defender_su30_02', time).pose.position)),
  aircraft_egress: null,
  rescue_convoy_redirect: point('Support convoy at redirect', 'support-convoy', convoyAt),
  rescue_convoy_chokepoint: point('Support convoy at chokepoint', 'support-convoy', convoyAt),
  rescue_route_secondary_hit: point('Dry-wash bridge', 'corridor', poseXZ(SUPPORT_BRIDGE_POSITION)),
  rescue_convoy_abandon_approach: point('Support convoy at withdrawal', 'support-convoy', convoyAt),
  pantsir_02_relocate: point('Pantsir 02 at relocation', 'secondary-pantsir', (time) => poseXZ(deriveSecondaryPantsirState(time).pose.position)),
  pantsir_02_destroyed: point('Pantsir 02 impact', 'secondary-pantsir', (time) => poseXZ(deriveSecondaryPantsirState(time).destruction.impactPosition)),
  lav_group_01_disembark: point('West LCAC ramp', 'lav-west', (time) => poseXZ(deriveLandingCraft(LCAC_IDS[0], time).mechanics.rampTipPosition)),
  lav_group_02_disembark: point('East LCAC ramp', 'lav-east', (time) => poseXZ(deriveLandingCraft(LCAC_IDS[1], time).mechanics.rampTipPosition)),
  lav_inland_spread: region('Remote Beachhead roads', 'beachhead', beachhead),
  scripted_phase_complete: null,
  lcac_departure: region('Remote Beachhead approaches', 'beach-offshore', beachhead),
  lcac_01_shallow_water: point('West nearshore gate', 'lcac-west', LANDING_SITES[0].gate),
  lcac_02_shallow_water: point('East nearshore gate', 'lcac-east', LANDING_SITES[1].gate),
  lcac_01_beach: point('West landing', 'lcac-west', LANDING_SITES[0].beach),
  lcac_02_beach: point('East landing', 'lcac-east', LANDING_SITES[1].beach),
}

function eventTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const withinMinute = String(Number((seconds % 60).toFixed(6))).padStart(2, '0')
  const [whole, fraction] = withinMinute.split('.')
  return `T+${String(minutes).padStart(2, '0')}:${whole!.padStart(2, '0')}${fraction ? '.' + fraction : ''}`
}

function searchText(value: string) {
  return value
    .toLowerCase()
    .replace(/[‐–—]/g, '-')
    .replaceAll('_', ' ')
}

export const OBSERVATION_EVENTS = SIMULATION_EVENTS.map((event, index) => {
  const label = EVENT_LABELS[event.id]
  const place = PLACES[event.id]
  const timeLabel = eventTime(event.atSeconds)
  return { event, index, label, place, timeLabel, search: searchText(`${label} ${place?.name ?? ''} ${event.id} ${timeLabel} ${event.atSeconds}`) }
})

export type ObservationEvent = (typeof OBSERVATION_EVENTS)[number]
export const observationEventsById = new Map<ObservationEventId, ObservationEvent>(OBSERVATION_EVENTS.map((entry) => [entry.event.id, entry]))

export function reachedObservationEventCount(time: number) {
  let start = 0
  let end = SIMULATION_EVENTS.length
  while (start < end) {
    const middle = Math.floor((start + end) / 2)
    if (hasReachedEvent(time, SIMULATION_EVENTS[middle]!.atSeconds)) start = middle + 1
    else end = middle
  }
  return start
}

export function findObservationEvents(query: string) {
  const terms = searchText(query).trim().split(/\s+/).filter(Boolean)
  return terms.length ? OBSERVATION_EVENTS.filter((entry) => terms.every((term) => entry.search.includes(term))) : OBSERVATION_EVENTS
}
