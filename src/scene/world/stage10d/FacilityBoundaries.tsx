import type { Group } from 'three'

import { useEffect, useMemo } from 'react'

import type { Stage2Materials } from '../stage2/stage2Materials'

import { createEnvironmentResponseGroup, createEnvironmentUserData } from '../stage2/environment/responseGroups'
import { TerrainPolygonSurface } from '../stage2/Stage2Meshes'
import { COURTYARD_FENCE_HEIGHT, facilityBoundary, serviceBoundary } from './boundaryLayout'
import { courtyardAccessories, courtyardHeight, districtFenceHeight, gateParts } from './entries'
import { createEntrySignMaterial, createThresholdGeometry, entrySignGeometry, thresholdMaterial } from './entrySurfaces'
import { fittedFence, galvanizedWireMaterial, WIRE_DRAW_DISTANCE } from './fittedFence'
import { batchFixtures } from './fixtures'
import { OwnershipFlag } from './OwnershipFlag'
import { observationCabin, RADAR_WALK } from './radarCabin'
import { useSceneryRanges } from './sceneryRanges'

const storage = createEnvironmentResponseGroup('storage-security-fence', 'region_b_storage_district', 'fence')
const radar = createEnvironmentResponseGroup('radar-hill-fence', 'region_c_radar_hill', 'fence')
const yard = createEnvironmentResponseGroup('harbor-service-entry', 'region_a_harbor_district', 'fence')
const districtNames = ['fuel-compound-security', 'ammunition-compound-security', 'radar-hill-security-perimeter'] as const

function facilityDrawRanges(root: Group) {
  return root.children.flatMap((site) => [
    { object: site, distance: 4000 },
    ...site.children.map((object) => {
      if (object.name.endsWith(':wire-infill')) return { object, distance: WIRE_DRAW_DISTANCE, absolute: true }
      if (object.name.endsWith(':enamel-signs')) return { object, distance: 900 }
      if (object.name.endsWith(':thresholds') || object.name === 'radar-entry-gravel-approach') return { object, distance: 720 }
      if (object.castShadow) return { object, distance: 2800, shadowDistance: 2200 }
      return { object, distance: 4000 }
    }),
  ])
}

function createFacilityResources(materials: Stage2Materials) {
  const siteRows = ([0, 1, 2] as const).map((i) => {
    const { mounted, id } = facilityBoundary(i)
    const heightAt = districtFenceHeight(i)
    return {
      name: districtNames[i],
      id,
      response: i === 2 ? radar : storage,
      span: fittedFence(
        mounted.flatMap((row) => row.runs),
        heightAt,
        2.67,
      ),
      gates: mounted.flatMap((row) => row.openings.map((opening) => gateParts(opening, row.offset >= 0, false, heightAt))),
      rows: mounted,
      extra: i === 2 ? observationCabin() : [],
    }
  })
  const court = serviceBoundary()
  const courtyard = courtyardAccessories()
  const sites = [
    ...siteRows,
    {
      name: 'harbor-service-entry',
      id: 'harbor_service_entry_boundary',
      response: yard,
      span: fittedFence(court.runs, courtyardHeight, COURTYARD_FENCE_HEIGHT, true),
      gates: court.openings.map((opening) => gateParts(opening, true, true)),
      rows: [court],
      extra: courtyard.parts,
    },
  ].map(({ name, id, response, span, gates, rows, extra }) => {
    const gateParts = gates.flatMap((gate) => gate.parts)
    return {
      name,
      placement: {
        ...createEnvironmentUserData(id, response, span.frame.length + gateParts.length + extra.length),
        openings: rows.flatMap(({ offset, openings }) => openings.map((opening) => ({ ...opening, offset }))),
        footings: gates.flatMap((gate) => gate.feet),
        posts: span.supports,
      },
      wire: span.wire,
      fixtures: [...batchFixtures(name + '-frame', span.frame, materials, false), ...batchFixtures(name + '-entries', [...gateParts, ...extra], materials, true)],
      signs: entrySignGeometry(gates.flatMap((gate) => gate.signs)),
      thresholds: createThresholdGeometry(gates.flatMap((gate) => gate.marks)),
    }
  })
  const wire = galvanizedWireMaterial(),
    signage = createEntrySignMaterial(),
    thresholds = thresholdMaterial()
  return {
    sites,
    wire,
    signage,
    thresholds,
    flag: courtyard.flag,
    dispose() {
      for (const site of sites) {
        site.fixtures.forEach((mesh) => mesh.dispose())
        site.wire.dispose()
        site.signs.dispose()
        site.thresholds.dispose()
      }
      wire.dispose()
      signage.dispose()
      thresholds.dispose()
    },
  }
}

export function FacilityBoundaries({ materials }: { materials: Stage2Materials }) {
  const resources = useMemo(() => createFacilityResources(materials), [materials])
  const root = useSceneryRanges(facilityDrawRanges)
  useEffect(() => () => resources.dispose(), [resources])
  return (
    <group ref={root} name="stage10d-facility-entrances" dispose={null}>
      {resources.sites.map((site) => (
        <group key={site.name} name={site.name} userData={site.placement}>
          {site.fixtures.map((mesh) => (
            <primitive key={mesh.name} object={mesh} />
          ))}
          <mesh name={site.name + ':wire-infill'} geometry={site.wire} material={resources.wire} receiveShadow />
          <mesh name={site.name + ':enamel-signs'} geometry={site.signs} material={resources.signage.material} receiveShadow />
          <mesh name={site.name + ':thresholds'} geometry={site.thresholds} material={resources.thresholds} receiveShadow />
          {site.name === 'radar-hill-security-perimeter' && <TerrainPolygonSurface name="radar-entry-gravel-approach" material={materials.gravel} points={RADAR_WALK} yOffset={0.02} />}
          {site.name === 'harbor-service-entry' && <OwnershipFlag attachment={resources.flag} side="defender" />}
        </group>
      ))}
    </group>
  )
}
