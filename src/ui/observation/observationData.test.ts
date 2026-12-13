import { beforeAll, describe, expect, it } from 'vitest'

import { LANDING_SITES } from '@/scene/world/landing/landingSiteData'
import { deriveRuntimeWorldState } from '@/simulation/runtime'
import { getReachedSimulationEvents, SIMULATION_EVENTS } from '@/simulation/timeline'

import { findObservationEvents, OBSERVATION_EVENTS, observationEventsById, reachedObservationEventCount } from './eventLocations'
import { liveMapMarkers, mapContains, MAP_DESTINATIONS, poseXZ, projectMap } from './mapPositions'
import { frameMapEvent, MAP_OVERVIEW, mapRuler, mapViewBox, mapViewContains, mapViewHeight, mapViewWidth, normalizedMapPoint, panMap, zoomMap } from './mapViewport'

beforeAll(() => {
  deriveRuntimeWorldState(0)
})
beforeAll(() => {
  deriveRuntimeWorldState(188)
})
beforeAll(() => {
  deriveRuntimeWorldState(7200)
})

describe('north-up observation chart', () => {
  it('uses the technical map frame with equal ten-metre units', () => {
    expect(mapViewBox(MAP_OVERVIEW)).toBe('100 80 1400 1000')
    expect(projectMap([-7000, 5000])).toEqual([100, 80])
    expect(projectMap([7000, -5000])).toEqual([1500, 1080])
    expect(projectMap([-4800, -2700])).toEqual([320, 850])
    expect(projectMap([-3650, 4330])).toEqual([435, 147])
    expect(projectMap([3550, 4150])).toEqual([1155, 165])
    expect(projectMap([-550, 2050])).toEqual([745, 375])
    expect(projectMap([2860, -2979])).toEqual([1086, 877.9])
    expect(projectMap(LANDING_SITES[0].gate)).toEqual([1230, 896])
    expect(projectMap(LANDING_SITES[1].gate)).toEqual([1340, 879])
    expect(mapContains([7000, -5000])).toBe(true)
    expect(mapContains([7000.1, -5000])).toBe(false)
    expect(MAP_DESTINATIONS.every(({ position }) => mapContains(position))).toBe(true)
  })

  it('uses mounted poses and only includes detached payload in the ashore markers', () => {
    const states = [0, 53, 150, 163, 169, 174, 181, 190].map(deriveRuntimeWorldState)
    const mixed = new Set<string>()
    for (const state of states) {
      const markers = liveMapMarkers(state)
      expect(new Set(markers.map(({ id }) => id)).size).toBe(markers.length)
      const actor = (id: string) => markers.find((marker) => marker.id === id)
      expect(actor('wasp')?.position).toEqual(poseXZ(state.wasp.pose.position))
      expect(actor('molniya')?.position).toEqual(poseXZ(state.stage3.molniya.pose.position))
      const trucks = Object.values(state.stage4b2c.convoy.vehicles)
      expect(actor('support-convoy')?.position).toEqual([trucks.reduce((sum, truck) => sum + truck.pose.position.x, 0) / 6, trucks.reduce((sum, truck) => sum + truck.pose.position.z, 0) / 6])
      for (const id of state.landing.orderedCraftIds) {
        const craft = state.landing.crafts[id]
        const group = state.landing.groups[craft.payloadGroupId]
        const groupMarker = actor(craft.payloadGroupId)
        expect(actor(id)?.position).toEqual(poseXZ(craft.pose.position))
        const ashore = group.payloadIds.map((payloadId) => state.landing.payload[payloadId]).filter(({ attachedToCarrierId, occupancy }) => !attachedToCarrierId && occupancy === 'ashore')
        if (!ashore.length) {
          expect(groupMarker).toBeUndefined()
          continue
        }
        if (group.embarkedCount || group.transferringCount) mixed.add(id)
        expect(groupMarker?.status).toBe(`${ashore.length} ashore`)
        const average = (axis: 'x' | 'z') => ashore.reduce((sum, payload) => sum + payload.pose.position[axis], 0) / ashore.length
        expect(groupMarker?.position).toEqual([average('x'), average('z')])
      }
    }
    expect(mixed.size).toBe(2)
  })

  it('distinguishes a departed actor from an active source beyond the frame', () => {
    const world = deriveRuntimeWorldState(7200)
    const markers = liveMapMarkers({ ...world, wasp: { ...world.wasp, pose: { ...world.wasp.pose, position: { x: 7010, y: 0, z: 30 } } } })
    expect(markers.find(({ id }) => id === 'wasp')).toMatchObject({ position: [7010, 30], presence: 'outside', status: 'Outside map' })
    expect(markers.find(({ id }) => id === 'molniya')).toMatchObject({ presence: 'departed', status: 'Departed' })
  })

  it('zooms on both axes, clamps panning and keeps the ruler proportional', () => {
    const view = zoomMap(MAP_OVERVIEW, 2)
    expect(mapViewBox(view)).toBe('450 330 700 500')
    expect(normalizedMapPoint(view, [800, 580])).toEqual([0.5, 0.5])
    expect(mapViewWidth(view) / mapViewHeight(view)).toBe(1.4)
    expect(panMap(view, -1600, -1200)).toEqual({ x: 100, y: 80, zoom: 2 })
    const edge = panMap(view, 1600, 1200)
    expect(edge).toEqual({ x: 800, y: 580, zoom: 2 })
    expect(panMap(edge, 10, 10)).toBe(edge)
    expect(mapViewContains(edge, 1220, 850)).toBe(true)
    expect(mapViewContains(edge, 790, 850)).toBe(false)
    expect(zoomMap(edge, 12).zoom).toBe(4)
    expect(zoomMap(edge, 0)).toBe(MAP_OVERVIEW)
    for (const zoom of [1, 2, 3.25, 4]) {
      const sized = zoomMap(view, zoom)
      const { meters, percent } = mapRuler(sized)
      expect((percent / 100) * mapViewWidth(sized) * 10).toBeCloseTo(meters, 8)
    }
  })

  it('frames historical positions and region edges inside the authored extent', () => {
    const point = { kind: 'point', position: [-545, 2050] } as const
    const view = frameMapEvent(point)
    expect(view.zoom).toBe(3)
    for (const coordinate of normalizedMapPoint(view, projectMap(point.position))) expect(coordinate).toBeCloseTo(0.5, 10)
    const region = observationEventsById.get('ammunition_cookoff_begin')?.place?.anchor?.(116)
    expect(region?.kind).toBe('region')
    if (region?.kind !== 'region' || !('outline' in region.region)) throw new Error('Expected the ammunition compound outline')
    const regional = frameMapEvent(region)
    expect(regional.zoom).toBeGreaterThan(1)
    expect(region.region.outline.every((xz) => mapViewContains(regional, ...projectMap(xz)))).toBe(true)
    expect(frameMapEvent({ kind: 'point', position: [7200, 0] })).toBe(MAP_OVERVIEW)
    expect(frameMapEvent()).toBe(MAP_OVERVIEW)
  })
})

describe('authored event entries', () => {
  it('keeps 51 individually searchable rows in source order and displays the endpoint', () => {
    expect(OBSERVATION_EVENTS.map(({ event }) => event)).toEqual(SIMULATION_EVENTS)
    expect(observationEventsById.size).toBe(51)
    expect(findObservationEvents(' T+03:00 ').map(({ event }) => event.id)).toEqual(['scripted_phase_complete'])
    expect(findObservationEvents('  East LAV begins  ').map(({ event }) => event.id)).toEqual(['lav_group_02_disembark'])
    expect(findObservationEvents(' fuel 92 ').map(({ event }) => event.id)).toEqual(['fuel_storage_cascade'])
    expect(findObservationEvents('')).toBe(OBSERVATION_EVENTS)
    expect(findObservationEvents('nothing here')).toEqual([])
  })

  it('matches reach counts at every boundary, including ties and backward seeks', () => {
    const samples = [7200, ...SIMULATION_EVENTS.flatMap(({ atSeconds }) => [atSeconds + 0.001, atSeconds - 0.001, atSeconds]).reverse()]
    for (const time of samples) expect(reachedObservationEventCount(time)).toBe(getReachedSimulationEvents(time).length)
  })

  it('resolves historical impact points, area events and location-free previews', () => {
    const matched = observationEventsById.get('fuel_storage_cascade')!
    expect(matched.place?.anchor?.(matched.event.atSeconds)).toEqual({ kind: 'point', position: [-545, 2050] })
    const harbor = observationEventsById.get('molniya_departure')!
    const position = poseXZ(deriveRuntimeWorldState(harbor.event.atSeconds).stage3.molniya.pose.position)
    deriveRuntimeWorldState(7200)
    expect(harbor.place?.anchor?.(harbor.event.atSeconds)).toEqual({ kind: 'point', position })
    expect(observationEventsById.get('ammunition_cookoff_begin')?.place?.anchor?.(116)?.kind).toBe('region')
    expect(observationEventsById.get('scripted_phase_complete')?.place).toBeNull()
  })
})
