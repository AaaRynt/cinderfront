import type { Dispatch, KeyboardEvent, PointerEvent, SetStateAction } from 'react'

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, MapPin, Minus, Plus } from 'lucide-react'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { CameraPreset } from '@/scene/camera/cameraStore'

import { useCameraStore } from '@/scene/camera/cameraStore'
import { LANDING_SITES } from '@/scene/world/landing/landingSiteData'
import { AMMUNITION_BUNKERS, BEACH_FEATURES, FUEL_TANKS, HARBOR_FEATURES, INDUSTRIAL_FEATURES, REGION_BOUNDARIES, ROAD_DEFINITIONS, WATER_POLYGONS } from '@/scene/world/stage2/stage2Data'
import { CREEK_HEAD_Z, CREEK_OUTLET, creekSection } from '@/scene/world/stage10a/coastalCreek'
import { MAINLAND_POLYGON_XZ } from '@/scene/world/worldData'
import { LCAC_APPROACHES } from '@/simulation/landingCraftPaths'
import { deriveRuntimeWorldState } from '@/simulation/runtime'
import { useSimulationStore } from '@/simulation/store'

import type { EventAnchor, ObservationEvent } from './eventLocations'
import type { LiveMapMarker } from './mapPositions'
import type { MapView } from './mapViewport'

import { liveMapMarkers, MAP_DESTINATIONS, MAP_FRAME, mapOutline, METERS_PER_MAP_UNIT, projectMap } from './mapPositions'
import { MAP_OVERVIEW, mapRuler, mapViewBox, mapViewContains, mapViewHeight, mapViewIntersectsEvent, mapViewWidth, MAX_MAP_ZOOM, normalizedMapPoint, panMap, zoomMap } from './mapViewport'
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
const tanks = FUEL_TANKS.map(({ id, center, radiusM }) => ({ id, point: projectMap(center), radius: radiusM / METERS_PER_MAP_UNIT }))
const bunkers = AMMUNITION_BUNKERS.map(({ id, center }) => ({ id, point: projectMap(center) }))
const pins = MAP_DESTINATIONS.map((place) => ({ ...place, point: projectMap(place.position) }))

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
    </g>
  )
})

const HistoricalMark = memo(function HistoricalMark({ entry, anchor, view }: { entry: ObservationEvent; anchor: EventAnchor; view: MapView }) {
  if (!mapViewIntersectsEvent(view, anchor)) return null
  if (anchor.kind === 'region') {
    const { region } = anchor
    const style = { strokeWidth: 5 / view.zoom, strokeDasharray: `${13 / view.zoom} ${9 / view.zoom}` }
    if ('outline' in region) return <polygon className="map-event-region" points={mapOutline(region.outline)} data-map-event={entry.event.id} style={style} />
    const [x, y] = projectMap(region.center)
    return <ellipse className="map-event-region" cx={x} cy={y} rx={region.radiusX / METERS_PER_MAP_UNIT} ry={region.radiusZ / METERS_PER_MAP_UNIT} data-map-event={entry.event.id} style={style} />
  }
  const [x, y] = projectMap(anchor.position)
  return (
    <g className="map-event-point" transform={`translate(${x} ${y}) scale(${1 / view.zoom})`} data-map-event={entry.event.id}>
      <title>
        {entry.place?.name} · {entry.timeLabel}
      </title>
      <path className="map-event-outline" d="M0 -38L38 0 0 38 -38 0Z" />
      <path d="M0 -16L16 0 0 16 -16 0Z" />
    </g>
  )
})

const shapes = {
  ship: 'M0 -13L13 0 0 13 -13 0Z',
  convoy: 'M-11 -11H11V11H-11Z',
  craft: 'M-15 0A15 15 0 1 0 15 0A15 15 0 1 0 -15 0',
  ashore: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0',
}

type ChartMarker = Omit<LiveMapMarker, 'position' | 'presence'> & { x: number; y: number; presence: LiveMapMarker['presence'] | 'outside-view' }

const LiveMarker = memo(function LiveMarker({ id, x, y, color, label, status, symbol, zoom }: ChartMarker & { zoom: number }) {
  return (
    <g data-map-actor={id} data-color={color} className="map-live-marker" transform={`translate(${x} ${y}) scale(${1 / zoom})`}>
      <title>
        {label} · {status}
      </title>
      <path data-symbol={symbol} d={shapes[symbol]} />
    </g>
  )
})

const LiveMapKey = memo(
  function LiveMapKey({ markers }: { markers: readonly ChartMarker[] }) {
    return (
      <>
        <div className="observation-map-key">
          <span>Live positions</span>
          <i aria-hidden="true" />
          <span>Destination</span>
        </div>
        <ul className="observation-live-list" aria-label="Live positions">
          {markers.map(({ id, symbol, label, status, color, presence }) => (
            <li key={id} data-actor-status={id} data-presence={presence} data-color={color}>
              <svg viewBox="-18 -18 36 36" className="map-live-marker" aria-hidden="true">
                <path data-symbol={symbol} d={shapes[symbol]} />
              </svg>
              <div>
                <strong>{label}</strong>
                <span>{presence === 'outside-view' ? `Outside view · ${status}` : status}</span>
              </div>
            </li>
          ))}
        </ul>
      </>
    )
  },
  ({ markers: before }, { markers: after }) =>
    before.length === after.length &&
    before.every((b, i) => {
      const a = after[i]!
      return b.id === a.id && b.symbol === a.symbol && b.label === a.label && b.status === a.status && b.color === a.color && b.presence === a.presence
    }),
)

const DestinationPins = memo(function DestinationPins({ activePreset, anchor, ready, view }: { activePreset: CameraPreset; anchor?: EventAnchor; ready: boolean; view: MapView }) {
  const eventPoint = anchor?.kind === 'point' && mapViewIntersectsEvent(view, anchor) ? projectMap(anchor.position) : undefined
  return (
    <div className="observation-pins" role="group" aria-label="Map destinations">
      {pins.map((place) => {
        if (!mapViewContains(view, ...place.point)) return null
        const [x, y] = normalizedMapPoint(view, place.point)
        const nearEvent = eventPoint && Math.hypot(eventPoint[0] - place.point[0], eventPoint[1] - place.point[1]) * view.zoom < 22
        let side = place.labelSide
        if (view.zoom > 1) {
          if (x < 0.2) side = 'right'
          else if (x > 0.8) side = 'left'
          else if (side === 'above' && y < 0.12) side = 'below'
          else if (side === 'below' && y > 0.88) side = 'above'
        }
        return (
          <button
            type="button"
            key={place.preset}
            aria-label={place.name}
            aria-pressed={place.preset === activePreset}
            data-destination={place.preset}
            data-label-side={side}
            data-near-event={nearEvent || undefined}
            title={place.name}
            disabled={!ready}
            style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            onClick={() => viewObservationPlace(place.preset)}
          >
            <span className="observation-pin-dot" aria-hidden="true" />
            <span className="observation-pin-label" aria-hidden="true">
              {place.label ?? place.name}
            </span>
          </button>
        )
      })}
    </div>
  )
})

const DestinationList = memo(function DestinationList({ activePreset, ready }: { activePreset: CameraPreset; ready: boolean }) {
  return (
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
  )
})

type SetView = Dispatch<SetStateAction<MapView>>

const panDirections = [
  { name: 'west', key: 'ArrowLeft', x: -1, y: 0, icon: ChevronLeft },
  { name: 'north', key: 'ArrowUp', x: 0, y: -1, icon: ChevronUp },
  { name: 'south', key: 'ArrowDown', x: 0, y: 1, icon: ChevronDown },
  { name: 'east', key: 'ArrowRight', x: 1, y: 0, icon: ChevronRight },
] as const

function nudgeMap(view: MapView, x: number, y: number) {
  return panMap(view, (x * mapViewWidth(view)) / 5, (y * mapViewHeight(view)) / 5)
}

function stepZoom(view: MapView, direction: 1 | -1) {
  const zoom = direction > 0 ? Math.floor(view.zoom) + 1 : Math.ceil(view.zoom) - 1
  return zoomMap(view, zoom)
}

function ChartNavigation({ view, setView, onFit }: { view: MapView; setView: SetView; onFit: () => void }) {
  return (
    <div className="observation-chart-nav" role="group" aria-label="Chart navigation">
      <div className="observation-zoom-actions">
        <button type="button" aria-label="Zoom out map" title="Zoom out (−)" disabled={view.zoom <= 1} onClick={() => setView((previous) => stepZoom(previous, -1))}>
          <Minus size={16} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Zoom in map" title="Zoom in (+)" disabled={view.zoom >= MAX_MAP_ZOOM} onClick={() => setView((previous) => stepZoom(previous, 1))}>
          <Plus size={16} aria-hidden="true" />
        </button>
        <button type="button" title="Fit map (Home)" disabled={view.zoom <= 1} onClick={onFit}>
          Fit map
        </button>
      </div>
      <div className="observation-pan-actions" role="group" aria-label="Pan chart">
        {panDirections.map(({ name, x, y, icon: Icon }) => (
          <button type="button" key={name} aria-label={`Pan ${name}`} title={`Pan ${name}`} disabled={view.zoom <= 1} onClick={() => setView((previous) => nudgeMap(previous, x, y))}>
            <Icon size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}

const MapRuler = memo(function MapRuler({ view }: { view: MapView }) {
  const { meters, percent } = mapRuler(view)
  return (
    <>
      <div className="observation-map-north" role="img" aria-label="North up">
        <span aria-hidden="true">N</span>
        <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
          <path d="M5 0L10 12 5 9 0 12Z" fill="currentColor" />
        </svg>
      </div>
      <div className="observation-map-scale" style={{ width: `${percent}%` }} role="img" aria-label={`Scale ${meters} metres`}>
        <span aria-hidden="true">{meters >= 1000 ? `${meters / 1000} km` : `${meters} m`}</span>
        <i aria-hidden="true" />
      </div>
    </>
  )
})

const HistoricalLabel = memo(function HistoricalLabel({ entry, anchor, view }: { entry: ObservationEvent; anchor?: EventAnchor; view: MapView }) {
  const outside = anchor && !mapViewIntersectsEvent(MAP_OVERVIEW, anchor)
  const outsideView = anchor && !outside && !mapViewIntersectsEvent(view, anchor)
  return (
    <div className="observation-map-event">
      <MapPin aria-hidden="true" size={15} />
      <div>
        <strong>
          {entry.timeLabel} · {entry.label}
        </strong>
        <span>{anchor ? `${anchor.kind === 'region' ? 'Region · ' : 'Historical position · '}${entry.place!.name}${outside ? ' · Outside map' : outsideView ? ' · Outside view' : ''}` : 'No single map position'}</span>
      </div>
    </div>
  )
})

function LiveChart({ activePreset, anchor, entry, ready, view, setView, onFit }: { activePreset: CameraPreset; anchor?: EventAnchor; entry?: ObservationEvent; ready: boolean; view: MapView; setView: SetView; onFit: () => void }) {
  const time = useSimulationStore((state) => state.timeSeconds)
  // The HUD and scene already sample this time. Use their resolved world without
  // forwarding it through the panel. Chart controls and geometry stay separate.
  const live = useMemo(() => liveMapMarkers(deriveRuntimeWorldState(time)), [time])
  const markers: ChartMarker[] = live.map(({ position, presence, ...marker }) => {
    const [x, y] = projectMap(position)
    return { ...marker, x, y, presence: presence === 'visible' && !mapViewContains(view, x, y) ? 'outside-view' : presence }
  })
  const drag = useRef<{ id: number; x: number; y: number; unitsPerPixel: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (view.zoom <= 1 || event.pointerType === 'touch' || event.button !== 0 || (event.target as Element).closest('button')) return
    const chart = event.currentTarget
    event.preventDefault()
    chart.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, unitsPerPixel: mapViewWidth(view) / chart.getBoundingClientRect().width }
    setDragging(true)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || start.id !== event.pointerId) return
    const dx = (start.x - event.clientX) * start.unitsPerPixel
    const dy = (start.y - event.clientY) * start.unitsPerPixel
    start.x = event.clientX
    start.y = event.clientY
    setView((previous) => panMap(previous, dx, dy))
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return
    drag.current = null
    setDragging(false)
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return
    const direction = panDirections.find(({ key }) => key === event.key)
    if (direction) setView((previous) => nudgeMap(previous, direction.x, direction.y))
    else if (event.key === '+' || event.key === '=') setView((previous) => stepZoom(previous, 1))
    else if (event.key === '-') setView((previous) => stepZoom(previous, -1))
    else if (event.key === 'Home') onFit()
    else return
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <>
      <div
        className="observation-chart"
        role="region"
        aria-label="Ash Harbor chart"
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight = - Home"
        tabIndex={0}
        data-zoomed={view.zoom > 1}
        data-dragging={dragging}
        onKeyDown={navigate}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
      >
        <svg className="observation-map-chart" viewBox={mapViewBox(view)} role="img" aria-labelledby="observation-map-title">
          <title id="observation-map-title">Ash Harbor map, north up</title>
          <MapBase />
          {markers.map((marker) => marker.presence === 'visible' && <LiveMarker key={marker.id} {...marker} zoom={view.zoom} />)}
          {entry && anchor && <HistoricalMark entry={entry} anchor={anchor} view={view} />}
        </svg>
        <DestinationPins activePreset={activePreset} anchor={anchor} ready={ready} view={view} />
        <MapRuler view={view} />
      </div>
      {entry && <HistoricalLabel entry={entry} anchor={anchor} view={view} />}
      <LiveMapKey markers={markers} />
    </>
  )
}

export function ObservationMap({ anchor, entry, ready, view, setView }: { anchor?: EventAnchor; entry?: ObservationEvent; ready: boolean; view: MapView; setView: SetView }) {
  const activePreset = useCameraStore((state) => state.preset)
  const scroll = useRef<HTMLDivElement>(null)
  const onFit = useCallback(() => {
    setView(MAP_OVERVIEW)
    if (scroll.current) scroll.current.scrollTop = 0
  }, [setView])

  useLayoutEffect(() => {
    // Selecting an event may put its anchor below the fold of a short panel.
    // Bring it into view on entry to the map without following live updates.
    const surface = scroll.current
    const mark = surface?.querySelector('[data-map-event]')
    const controls = surface?.querySelector('.observation-chart-nav')
    if (!surface || !mark || !controls) return
    const bounds = mark.getBoundingClientRect()
    const center = bounds.top + bounds.height / 2
    const top = controls.getBoundingClientRect().bottom + 5
    const bottom = surface.getBoundingClientRect().bottom - 5
    if (center < top || center > bottom) surface.scrollTop += center - (top + bottom) / 2
  }, [entry])

  return (
    <div className="observation-map-content" data-hud-scroll ref={scroll}>
      <ChartNavigation view={view} setView={setView} onFit={onFit} />
      <LiveChart activePreset={activePreset} anchor={anchor} entry={entry} ready={ready} view={view} setView={setView} onFit={onFit} />
      <DestinationList activePreset={activePreset} ready={ready} />
    </div>
  )
}
