import { ChevronDown, MapPin } from 'lucide-react'
import { memo } from 'react'

import type { CameraPreset } from '@/scene/camera/cameraStore'
import type { RuntimeWorldState } from '@/simulation/runtime'

import { LANDING_SITES } from '@/scene/world/landing/landingSiteData'
import { AMMUNITION_BUNKERS, BEACH_FEATURES, FUEL_TANKS, HARBOR_FEATURES, INDUSTRIAL_FEATURES, REGION_BOUNDARIES, ROAD_DEFINITIONS, WATER_POLYGONS } from '@/scene/world/stage2/stage2Data'
import { CREEK_HEAD_Z, CREEK_OUTLET, creekSection } from '@/scene/world/stage10a/coastalCreek'
import { MAINLAND_POLYGON_XZ } from '@/scene/world/worldData'
import { LCAC_APPROACHES } from '@/simulation/landingCraftPaths'

import type { EventAnchor, ObservationEvent } from './eventLocations'
import type { LiveMapMarker } from './mapPositions'

import { liveMapMarkers, mapContains, MAP_DESTINATIONS, MAP_FRAME, MAP_VIEW_BOX, mapOutline, projectMap } from './mapPositions'
import { viewObservationPlace } from './navigation'

const coast = mapOutline(MAINLAND_POLYGON_XZ)
const districts = [
  { id: 'radar', outline: mapOutline(REGION_BOUNDARIES.radarHill) },
  { id: 'corridor', outline: mapOutline(REGION_BOUNDARIES.convoyCorridor) },
  { id: 'strand', outline: mapOutline(BEACH_FEATURES.landingStrand) },
  { id: 'fuel', outline: mapOutline(INDUSTRIAL_FEATURES.fuelCompound) },
  { id: 'ammunition', outline: mapOutline(INDUSTRIAL_FEATURES.ammunitionCompound) },
  { id: 'harbor', outline: mapOutline(WATER_POLYGONS.harborBasin) },
]
const harborWorks = [...HARBOR_FEATURES.breakwaters, ...HARBOR_FEATURES.piers, ...HARBOR_FEATURES.jetties].map(({ id, points }) => ({ id, outline: mapOutline(points) }))
const roads = ROAD_DEFINITIONS.map(({ id, surface, points }) => ({ id, surface, outline: mapOutline(points) }))
const creek = mapOutline(
  Array.from({ length: 57 }, (_, i) => {
    const z = CREEK_HEAD_Z + ((CREEK_OUTLET[1] - CREEK_HEAD_Z) * i) / 56
    return [creekSection(z).x, z] as const
  }),
)
const approaches = LCAC_APPROACHES.map(({ path, pathId }, index) => ({
  id: pathId,
  outline: mapOutline(path.points.filter((_, i) => i % 32 === 0 || i === path.points.length - 1)),
  gate: projectMap(LANDING_SITES[index]!.gate),
}))
const gridX = Array.from({ length: 13 }, (_, index) => MAP_FRAME.x + (index + 1) * 100)
const gridY = Array.from({ length: 9 }, (_, index) => MAP_FRAME.y + (index + 1) * 100)
const tanks = FUEL_TANKS.map(({ id, center, radiusM }) => ({ id, point: projectMap(center), radius: radiusM / 10 }))
const bunkers = AMMUNITION_BUNKERS.map(({ id, center }) => ({ id, point: projectMap(center) }))
const pins = MAP_DESTINATIONS.map((place) => {
  const [x, y] = projectMap(place.position)
  return { ...place, style: { left: `${((x - MAP_FRAME.x) / MAP_FRAME.width) * 100}%`, top: `${((y - MAP_FRAME.y) / MAP_FRAME.height) * 100}%` } }
})

const MapBase = memo(function MapBase() {
  return (
    <g aria-hidden="true" className="observation-map-base">
      <rect className="map-sea" {...MAP_FRAME} />
      <polygon className="map-land" points={coast} />
      <g className="map-grid">
        {gridX.map((x) => (
          <path key={x} d={`M${x} ${MAP_FRAME.y}v${MAP_FRAME.height}`} />
        ))}
        {gridY.map((y) => (
          <path key={y} d={`M${MAP_FRAME.x} ${y}h${MAP_FRAME.width}`} />
        ))}
      </g>
      {districts.map(({ id, outline }) => (
        <polygon key={id} className="map-district" data-district={id} points={outline} />
      ))}
      {harborWorks.map(({ id, outline }) => (
        <polygon key={id} className="map-quay" points={outline} />
      ))}
      {roads.map(({ id, outline, surface }) => (
        <polyline key={id} className="map-road" data-surface={surface} points={outline} />
      ))}
      {tanks.map(({ id, point, radius }) => (
        <circle key={id} className="map-facility" cx={point[0]} cy={point[1]} r={radius} />
      ))}
      {bunkers.map(({ id, point }) => (
        <rect key={id} className="map-facility" x={point[0] - 8} y={point[1] - 6} width="16" height="12" rx="2" />
      ))}
      <polyline className="map-creek" points={creek} data-map-feature="west-bluff-creek" />
      {approaches.map(({ id, outline, gate }) => (
        <g key={id} data-map-feature={id}>
          <polyline className="map-approach" points={outline} />
          <circle className="map-gate" cx={gate[0]} cy={gate[1]} r="8" />
        </g>
      ))}
      <g className="map-north" transform="translate(1456 115)">
        <text x="0" y="0" textAnchor="middle">
          N
        </text>
        <path d="M0 14 -9 36 0 31 9 36Z" />
      </g>
      <g className="map-scale" transform="translate(150 1030)">
        <path d="M0 0v8h100V0" />
        <text x="50" y="-8" textAnchor="middle">
          1 km
        </text>
      </g>
    </g>
  )
})

function HistoricalMark({ entry, anchor }: { entry: ObservationEvent; anchor: EventAnchor }) {
  if (anchor.kind === 'region') {
    const { region } = anchor
    if ('outline' in region) return <polygon className="map-event-region" points={mapOutline(region.outline)} data-map-event={entry.event.id} />
    const [x, y] = projectMap(region.center)
    return <ellipse className="map-event-region" cx={x} cy={y} rx={region.radiusX / 10} ry={region.radiusZ / 10} data-map-event={entry.event.id} />
  }
  if (!mapContains(anchor.position)) return null
  const [x, y] = projectMap(anchor.position)
  return (
    <g className="map-event-point" transform={`translate(${x} ${y})`} data-map-event={entry.event.id}>
      <title>
        {entry.place?.name} · {entry.timeLabel}
      </title>
      <path className="map-event-outline" d="M0 -30L30 0 0 30 -30 0Z" />
      <path d="M0 -16L16 0 0 16 -16 0Z" />
    </g>
  )
}

const shapes = {
  ship: 'M0 -13L13 0 0 13 -13 0Z',
  convoy: 'M-11 -11H11V11H-11Z',
  craft: 'M-15 0A15 15 0 1 0 15 0A15 15 0 1 0 -15 0',
  ashore: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0',
}

function LiveMarker({ marker }: { marker: LiveMapMarker }) {
  if (marker.presence !== 'visible') return null
  const [x, y] = projectMap(marker.position)
  return (
    <g data-map-actor={marker.id} data-color={marker.color} className="map-live-marker" transform={`translate(${x} ${y})`}>
      <title>
        {marker.label} · {marker.status}
      </title>
      <path data-symbol={marker.symbol} d={shapes[marker.symbol]} />
    </g>
  )
}

function LiveMapKey({ markers }: { markers: readonly LiveMapMarker[] }) {
  return (
    <ul className="observation-live-list" aria-label="Live positions">
      {markers.map(({ id, symbol, label, status, color, presence }) => (
        <li key={id} data-actor-status={id} data-presence={presence} data-color={color}>
          <svg viewBox="-18 -18 36 36" className="map-live-marker" aria-hidden="true">
            <path data-symbol={symbol} d={shapes[symbol]} />
          </svg>
          <div>
            <strong>{label}</strong>
            <span>{status}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function ObservationMap({ activePreset, anchor, entry, ready, world }: { activePreset: CameraPreset; anchor?: EventAnchor; entry?: ObservationEvent; ready: boolean; world: RuntimeWorldState }) {
  const markers = liveMapMarkers(world)
  const outside = anchor?.kind === 'point' && !mapContains(anchor.position)
  return (
    <div className="observation-map-content" data-hud-scroll>
      <div className="observation-chart">
        <svg className="observation-map-chart" viewBox={MAP_VIEW_BOX} role="img" aria-labelledby="observation-map-title">
          <title id="observation-map-title">Ash Harbor map, north up</title>
          <MapBase />
          {markers.map((marker) => (
            <LiveMarker key={marker.id} marker={marker} />
          ))}
          {entry && anchor && <HistoricalMark entry={entry} anchor={anchor} />}
        </svg>
        <div className="observation-pins" role="group" aria-label="Map destinations">
          {pins.map((place) => (
            <button type="button" key={place.preset} aria-label={place.name} aria-pressed={place.preset === activePreset} data-destination={place.preset} data-label-side={place.labelSide} title={place.name} disabled={!ready} style={place.style} onClick={() => viewObservationPlace(place.preset)}>
              <span className="observation-pin-dot" aria-hidden="true" />
              <span className="observation-pin-label" aria-hidden="true">
                {place.label ?? place.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {entry && (
        <div className="observation-map-event">
          <MapPin aria-hidden="true" size={15} />
          <div>
            <strong>
              {entry.timeLabel} · {entry.label}
            </strong>
            <span>{anchor ? `${anchor.kind === 'region' ? 'Region · ' : 'Historical position · '}${entry.place!.name}${outside ? ' · outside map' : ''}` : 'No single map position'}</span>
          </div>
        </div>
      )}
      <div className="observation-map-key">
        <span>Live positions</span>
        <i aria-hidden="true" />
        <span>Destination</span>
      </div>
      <LiveMapKey markers={markers} />
      <details className="observation-destinations">
        <summary>
          Destinations <ChevronDown aria-hidden="true" size={14} />
        </summary>
        <div role="group" aria-label="Destination list">
          {MAP_DESTINATIONS.map((place) => (
            <button key={place.preset} type="button" disabled={!ready} aria-pressed={place.preset === activePreset} onClick={() => viewObservationPlace(place.preset)}>
              {place.name}
            </button>
          ))}
        </div>
      </details>
    </div>
  )
}
