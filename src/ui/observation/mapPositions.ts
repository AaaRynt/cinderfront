import type { CameraPreset } from '@/scene/camera/cameraStore'
import type { WorldPosition, XZPoint } from '@/scene/world/worldData'
import type { RuntimeWorldState } from '@/simulation/runtime'
import type { SupportConvoyGroupState } from '@/simulation/supportConvoyTypes'
import type { Vector3 } from '@/simulation/types'

import { ENVIRONMENT_DETAILS } from '@/scene/camera/environmentDetails'
import { LANDING_SITES } from '@/scene/world/landing/landingSiteData'
import { AMMUNITION_BUNKERS, FUEL_TANKS, WATER_POLYGONS } from '@/scene/world/stage2/stage2Data'
import { CREEK_CROSSING_Z, creekSection } from '@/scene/world/stage10a/coastalCreek'
import { COURTYARD_ENTRY_FOOTPRINT } from '@/scene/world/stage10d/boundaryLayout'
import { MAP_BOUNDS, RADAR_HILL_CENTER, WASP_ANCHOR, WORLD_SIZE_METERS } from '@/scene/world/worldData'
import { LCAC_IDS } from '@/simulation/landingCraftData'

// The frame and unit conversion match the projection in map-spec.yaml.
export const METERS_PER_MAP_UNIT = 10
export const MAP_FRAME = { x: 100, y: 80, width: WORLD_SIZE_METERS[0] / METERS_PER_MAP_UNIT, height: WORLD_SIZE_METERS[1] / METERS_PER_MAP_UNIT }

export function projectMap([x, z]: XZPoint): XZPoint {
  return [MAP_FRAME.x + (x - MAP_BOUNDS.xMin) / METERS_PER_MAP_UNIT, MAP_FRAME.y + (MAP_BOUNDS.zMax - z) / METERS_PER_MAP_UNIT]
}

export function mapContains([x, z]: XZPoint) {
  return x >= MAP_BOUNDS.xMin && x <= MAP_BOUNDS.xMax && z >= MAP_BOUNDS.zMin && z <= MAP_BOUNDS.zMax
}

export const poseXZ = ({ x, z }: Vector3): XZPoint => [x, z]
export const positionXZ = ([x, , z]: WorldPosition): XZPoint => [x, z]
export const mapOutline = (points: readonly XZPoint[]) =>
  points
    .map((p) =>
      projectMap(p)
        .map((n) => Number(n.toFixed(2)))
        .join(','),
    )
    .join(' ')

function center(points: readonly XZPoint[]): XZPoint {
  return [points.reduce((sum, p) => sum + p[0], 0) / points.length, points.reduce((sum, p) => sum + p[1], 0) / points.length]
}

export function convoyCenter(convoy: SupportConvoyGroupState): XZPoint {
  return center(convoy.orderedVehicleIds.map((id) => poseXZ(convoy.vehicles[id].pose.position)))
}

interface MapDestination {
  name: string
  label?: string
  preset: CameraPreset
  position: XZPoint
  labelSide: 'left' | 'right' | 'above' | 'below'
}

export const MAP_DESTINATIONS: readonly MapDestination[] = [
  { name: 'Offshore', preset: 'wasp', position: WASP_ANCHOR.reserveCenterXZ, labelSide: 'below' },
  { name: 'Harbor', preset: 'harbor', position: center(WATER_POLYGONS.harborBasin), labelSide: 'left' },
  { name: 'Service courtyard', label: 'Courtyard', preset: 'service-courtyard', position: center(COURTYARD_ENTRY_FOOTPRINT), labelSide: 'right' },
  { name: 'Radar Hill', preset: 'radar-hill', position: positionXZ(RADAR_HILL_CENTER), labelSide: 'right' },
  { name: 'Fuel storage', preset: 'fuel-storage', position: FUEL_TANKS[4].center, labelSide: 'left' },
  { name: 'Ammunition', preset: 'ammunition', position: AMMUNITION_BUNKERS[3].center, labelSide: 'right' },
  { name: 'Inspection bay', preset: 'inspection-bay', position: positionXZ(ENVIRONMENT_DETAILS['inspection-bay'].target), labelSide: 'left' },
  { name: 'West Bluff Creek', preset: 'west-bluff-creek', position: [creekSection(CREEK_CROSSING_Z).x, CREEK_CROSSING_Z], labelSide: 'left' },
  { name: 'West landing', preset: 'lcac-west', position: LANDING_SITES[0].beach, labelSide: 'above' },
  { name: 'East landing', preset: 'lcac-east', position: LANDING_SITES[1].beach, labelSide: 'below' },
]

export interface LiveMapMarker {
  id: string
  label: string
  position: XZPoint
  symbol: 'ship' | 'convoy' | 'craft' | 'ashore'
  color: 'fleet' | 'harbor' | 'ground' | 'west' | 'east'
  presence: 'visible' | 'outside' | 'departed'
  status: string
}

function marker(id: string, label: string, position: XZPoint, symbol: LiveMapMarker['symbol'], color: LiveMapMarker['color'], status: string, departed = false): LiveMapMarker {
  const presence = departed ? 'departed' : mapContains(position) ? 'visible' : 'outside'
  return { id, label, position, symbol, color, presence, status: presence === 'departed' ? 'Departed' : presence === 'outside' ? 'Outside map' : status }
}

export function liveMapMarkers(world: RuntimeWorldState): LiveMapMarker[] {
  const { wasp, stage3, stage4b2c, landing, runtime } = world
  const markers = [
    marker('wasp', 'Wasp', poseXZ(wasp.pose.position), 'ship', 'fleet', runtime.survivors ? 'Offshore patrol' : 'Underway'),
    marker('molniya', 'Molniya', poseXZ(stage3.molniya.pose.position), 'ship', 'harbor', stage3.molniya.phase.replaceAll('-', ' '), runtime.survivors?.molniya.mapPresence === 'departed'),
    marker('support-convoy', 'Support convoy', convoyCenter(stage4b2c.convoy), 'convoy', 'ground', stage4b2c.convoy.phase.replaceAll('_', ' ')),
  ]
  for (const [index, id] of LCAC_IDS.entries()) {
    const craft = landing.crafts[id]
    const group = landing.groups[craft.payloadGroupId]
    const side = index === 0 ? 'West' : 'East'
    const color = index === 0 ? 'west' : 'east'
    const cargo = group.transferringCount ? `${group.embarkedCount} aboard · ${group.transferringCount} transferring` : group.embarkedCount ? `${group.embarkedCount} aboard` : 'Ramp clear'
    markers.push(marker(craft.id, `${side} LCAC`, poseXZ(craft.pose.position), 'craft', color, cargo))
    // One road marker represents the detached members. The craft covers the
    // attached and ramp cargo, including the moments with mixed wheel support.
    const ashore = group.payloadIds.map((payloadId) => landing.payload[payloadId]).filter((payload) => payload.occupancy === 'ashore' && payload.attachedToCarrierId === null)
    if (ashore.length) markers.push(marker(group.id, `${side} LAVs`, center(ashore.map(({ pose }) => poseXZ(pose.position))), 'ashore', color, `${ashore.length} ashore`))
  }
  return markers
}
