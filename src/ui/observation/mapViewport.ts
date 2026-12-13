import type { XZPoint } from '@/scene/world/worldData'

import type { EventAnchor } from './eventLocations'

import { MAP_FRAME, METERS_PER_MAP_UNIT, projectMap } from './mapPositions'

export interface MapView {
  readonly x: number
  readonly y: number
  readonly zoom: number
}

export const MAP_OVERVIEW: MapView = { x: MAP_FRAME.x, y: MAP_FRAME.y, zoom: 1 }
export const MAX_MAP_ZOOM = 4

export const mapViewWidth = (view: MapView) => MAP_FRAME.width / view.zoom
export const mapViewHeight = (view: MapView) => MAP_FRAME.height / view.zoom

export function mapViewBox(view: MapView) {
  return `${view.x} ${view.y} ${mapViewWidth(view)} ${mapViewHeight(view)}`
}

export function normalizedMapPoint(view: MapView, [x, y]: XZPoint): XZPoint {
  return [(x - view.x) / mapViewWidth(view), (y - view.y) / mapViewHeight(view)]
}

export function mapViewContains(view: MapView, x: number, y: number) {
  return x >= view.x && x <= view.x + mapViewWidth(view) && y >= view.y && y <= view.y + mapViewHeight(view)
}

function mapOrigin(x: number, y: number, zoom: number): MapView {
  if (zoom === 1) return MAP_OVERVIEW
  return {
    x: Math.min(MAP_FRAME.x + MAP_FRAME.width - MAP_FRAME.width / zoom, Math.max(MAP_FRAME.x, x)),
    y: Math.min(MAP_FRAME.y + MAP_FRAME.height - MAP_FRAME.height / zoom, Math.max(MAP_FRAME.y, y)),
    zoom,
  }
}

export function panMap(view: MapView, dx: number, dy: number): MapView {
  const next = mapOrigin(view.x + dx, view.y + dy, view.zoom)
  return next.x === view.x && next.y === view.y ? view : next
}

export function zoomMap(view: MapView, zoom: number): MapView {
  const bounded = Math.max(1, Math.min(MAX_MAP_ZOOM, zoom))
  if (bounded === view.zoom) return view
  return mapOrigin(view.x + (mapViewWidth(view) - MAP_FRAME.width / bounded) / 2, view.y + (mapViewHeight(view) - MAP_FRAME.height / bounded) / 2, bounded)
}

function eventBounds(anchor: EventAnchor) {
  if (anchor.kind === 'point') {
    const [x, y] = projectMap(anchor.position)
    return { left: x, top: y, right: x, bottom: y }
  }
  const { region } = anchor
  if ('outline' in region) {
    const outline = region.outline.map(projectMap)
    return { left: Math.min(...outline.map(([x]) => x)), top: Math.min(...outline.map(([, y]) => y)), right: Math.max(...outline.map(([x]) => x)), bottom: Math.max(...outline.map(([, y]) => y)) }
  }
  const [x, y] = projectMap(region.center)
  const rx = region.radiusX / METERS_PER_MAP_UNIT
  const ry = region.radiusZ / METERS_PER_MAP_UNIT
  return { left: x - rx, top: y - ry, right: x + rx, bottom: y + ry }
}

export function mapViewIntersectsEvent(view: MapView, anchor: EventAnchor) {
  const { left, right, top, bottom } = eventBounds(anchor)
  return left <= view.x + mapViewWidth(view) && right >= view.x && top <= view.y + mapViewHeight(view) && bottom >= view.y
}

export function frameMapEvent(anchor?: EventAnchor): MapView {
  if (!anchor || !mapViewIntersectsEvent(MAP_OVERVIEW, anchor)) return MAP_OVERVIEW
  const bounds = eventBounds(anchor)
  const left = Math.max(bounds.left, MAP_FRAME.x)
  const top = Math.max(bounds.top, MAP_FRAME.y)
  const right = Math.min(bounds.right, MAP_FRAME.x + MAP_FRAME.width)
  const bottom = Math.min(bounds.bottom, MAP_FRAME.y + MAP_FRAME.height)
  const zoom = anchor.kind === 'point' ? 3 : Math.max(1, Math.min(MAX_MAP_ZOOM, (MAP_FRAME.width * 0.76) / (right - left), (MAP_FRAME.height * 0.76) / (bottom - top)))
  return mapOrigin((left + right - MAP_FRAME.width / zoom) / 2, (top + bottom - MAP_FRAME.height / zoom) / 2, zoom)
}

export function mapRuler(view: MapView) {
  const widthMeters = mapViewWidth(view) * METERS_PER_MAP_UNIT
  const meters = [1000, 500, 250].find((length) => length <= widthMeters * 0.12) ?? 250
  return { meters, percent: (100 * meters) / widthMeters }
}
