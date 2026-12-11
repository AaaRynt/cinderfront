import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Box3, Ray, ShaderLib, Vector3, type MeshDepthMaterial, type WebGLRenderer } from 'three'
import { describe, expect, it } from 'vitest'

import { cameraFrame } from '@/scene/camera/cameraFraming'
import { WASP_GEOMETRY } from '@/scene/vehicles/waspGeometry'
import { withoutFacilityEntryAdditions } from '@/test/stage10dMapReview'
import { beforeStage11aSource, STAGE10D_REVIEWED_SOURCES } from '@/test/stage10dReviewedSources'

import { getLandingSupportHeight } from '../landing/landingTerrain'
import { getLandscapeMovementReservations } from '../landscape/landscapeReservations'
import { ROAD_DEFINITIONS } from '../stage2/stage2Data'
import { distanceToPolyline, getTerrainHeight, pointInPolygon } from '../stage2/terrainModel'
import { intersectsReservation } from '../stage4c/spatialReservations'
import { createLandingTrackGeometry } from '../stage10c/landingTracks'
import { MAINLAND_POLYGON_XZ } from '../worldData'
import { COURTYARD_ENTRY_FOOTPRINT, facilityBoundary, POST_EDGE_ALLOWANCE, RADAR_CABIN_FOOTPRINT, serviceBoundary, stepFrom } from './boundaryLayout'
import { coastalFragments } from './coastalRemnantLayout'
import { courtyardHeight, gateParts } from './entries'
import { fittedFence } from './fittedFence'
import { FIXTURE_BOX, type Fixture } from './fixtures'
import { createOwnershipCloth, flagClothPoint, WASP_FLAG_ATTACHMENT } from './flagCloth'
import { observationCabin, RADAR_WALK } from './radarCabin'

const mapPath = 'assets/map/map-spec.yaml'
const map = readFileSync(mapPath, 'utf8')
const diagramPath = 'assets/map/map-layout.svg'
const diagram = readFileSync(diagramPath, 'utf8')

function cornerSamples(part: Fixture) {
  const g = part.shape ?? FIXTURE_BOX
  g.computeBoundingBox()
  const { min, max } = g.boundingBox!
  return [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z).applyMatrix4(part.matrix))))
}
const footprintCenter = (part: Fixture) => new Vector3().setFromMatrixPosition(part.matrix)

describe('Stage 10D facility presentation', () => {
  it('adds only the two new map footprints and pins the reviewed scene mounts', () => {
    for (const [path, data] of [
      [mapPath, map],
      [diagramPath, diagram],
    ] as const) {
      expect(withoutFacilityEntryAdditions(path, data)).toBe(execFileSync('git', ['show', '8389209:' + path], { encoding: 'utf8' }))
    }
    for (const [id, polygon] of [
      ['harbor_service_entry_boundary', COURTYARD_ENTRY_FOOTPRINT],
      ['radar_access_observation_cabin', RADAR_CABIN_FOOTPRINT],
    ] as const) {
      const record = map.split('    - id: ' + id + '\n')[1]!.split('    - id:')[0]!
      expect(JSON.parse(record.match(/polygon_xz: (\[.*\])/)![1]!)).toEqual(polygon)
      expect(diagram).toContain(`id="${id}"><polygon points="${polygon.map((p) => p.join(',')).join(' ')}"`)
    }
    expect(Object.keys(STAGE10D_REVIEWED_SOURCES)).toHaveLength(5)
    for (const [path, expected] of Object.entries(STAGE10D_REVIEWED_SOURCES)) expect(createHash('sha256').update(beforeStage11aSource(path)).digest('hex'), path).toBe(expected)
  })

  it('projects all 11 authority apertures and preserves each route width through every row', () => {
    let count = 0
    for (const i of [0, 1, 2]) {
      const boundary = facilityBoundary(i)
      const record = map.split('    - id: ' + boundary.id + '\n')[1]!.split('    - id:')[0]!
      const line = record.match(/closed_polyline_xz: (\[.*\])/)![1]!
      expect(JSON.parse(line)).toEqual(boundary.path)
      expect(boundary.mounted.length).toBe(i === 2 ? 1 : 2)
      for (const opening of boundary.reference) {
        count++
        expect(opening.distanceFromAnchor).toBeLessThan(0.6)
        const ref = record.split('\n').find((line) => line.includes('id: ' + opening.id + ','))!
        expect(ref).toContain('point_xz: [' + opening.anchor.join(', ') + ']')
        expect(ref).toContain('clear_width_m: ' + opening.width)
        expect(ref).toContain(opening.route + ',')
      }
      for (const row of boundary.mounted) {
        for (const opening of row.openings) {
          expect(opening.clearWidth).toBeGreaterThanOrEqual(opening.width)
          expect(opening.clearWidth * opening.routeCrossingSine).toBeGreaterThanOrEqual(opening.corridorWidth)
          const left = stepFrom(opening.center, opening.along, -opening.cutWidth / 2)
          const right = stepFrom(opening.center, opening.along, opening.cutWidth / 2)
          const has = (p: readonly number[]) => row.runs.some(({ a, b }) => [a, b].some((q) => Math.hypot(q[0] - p[0]!, q[1] - p[1]!) < 1e-8))
          expect(has(left) && has(right), opening.id).toBe(true)
          const stands = gateParts(opening, row.offset >= 0).feet
          for (const { point, size, axis, bottom, top } of stands) {
            expect(size[0] / 2).toBeLessThan(POST_EDGE_ALLOWANCE)
            const across = [-axis[1], axis[0]] as const
            for (const u of [-0.5, 0, 0.5])
              for (const v of [-0.5, 0, 0.5]) {
                const height = getTerrainHeight(...stepFrom(stepFrom(point, axis, u * size[0]), across, v * size[1]))
                expect(height).toBeGreaterThan(bottom)
                expect(height).toBeLessThan(top)
              }
          }
        }
      }
    }
    expect(count).toBe(11)
  })

  it('seats the courtyard and radar assemblies while keeping the approach clear', () => {
    const yard = serviceBoundary()
    expect(yard.openings.map((x) => x.width)).toEqual([9.4, 3.1])
    const { supports, wire } = fittedFence(yard.runs, courtyardHeight, 2.05, true)
    try {
      expect(supports.every(([x, z]) => pointInPolygon(x, z, COURTYARD_ENTRY_FOOTPRINT))).toBe(true)
      const pos = wire.getAttribute('position')
      for (let i = 0; i < pos.count; i += 2) expect(pos.getY(i) - courtyardHeight(pos.getX(i), pos.getZ(i))).toBeCloseTo(0.1, 2)
    } finally {
      wire.dispose()
    }
    const cabin = observationCabin()
    const road = ROAD_DEFINITIONS.find((r) => r.id === 'road_ridge_access')!
    const bounds = new Box3()
    for (const p of cabin.flatMap(cornerSamples)) {
      expect(pointInPolygon(p.x, p.z, RADAR_CABIN_FOOTPRINT)).toBe(true)
      expect(distanceToPolyline(p.x, p.z, road.points)).toBeGreaterThan(road.widthM / 2 + 1.8)
      bounds.expandByPoint(p)
    }
    expect(RADAR_WALK.some(([x, z]) => distanceToPolyline(x, z, road.points) < road.widthM / 2 + 0.5)).toBe(true)
    const camera = cameraFrame('radar-hill', 25)
    const ray = new Ray(camera.position, camera.target.clone().sub(camera.position).normalize())
    expect(ray.intersectsBox(bounds)).toBe(false)
  })

  it('keeps each hoist fixed and shares visible and shadow displacement', () => {
    const colors = readFileSync('assets/vehicle/Belligerents.yaml', 'utf8')
    expect(colors).toContain("display_name: 'Attacker'")
    expect(colors).toContain("display_name: 'Defender'")
    expect(colors).toContain("'wasp-class'")
    const positions = WASP_GEOMETRY.islandHardware.getAttribute('position')
    let nearest = Infinity
    for (let i = 0; i < positions.count; i++) nearest = Math.min(nearest, new Vector3().fromBufferAttribute(positions, i).distanceTo(new Vector3(...WASP_FLAG_ATTACHMENT)))
    expect(nearest).toBeLessThan(0.18)
    for (const side of ['attacker', 'defender'] as const) {
      const clock = { value: 6 }
      const cloth = createOwnershipCloth(side, clock)
      try {
        const check = (m: typeof cloth.visible | MeshDepthMaterial, template: typeof ShaderLib.standard) => {
          const shader = { ...template, uniforms: {} } as Parameters<typeof m.onBeforeCompile>[0]
          m.onBeforeCompile(shader, {} as WebGLRenderer)
          expect(shader.uniforms.uLocalMotionTime).toBe(clock)
          return shader.vertexShader.match(/vec3 flagCloth\([\s\S]*?\n  \}/)![0]
        }
        expect(check(cloth.visible, ShaderLib.standard)).toBe(check(cloth.depth, ShaderLib.depth))
        const point = new Vector3()
        const ends: number[] = []
        for (let phase = 0; phase <= 10; phase += 0.25) {
          for (const v of [0, 0.5, 1]) {
            expect(point.fromArray(flagClothPoint(side, [0, v], phase, [37, 53])).distanceTo(new Vector3(...flagClothPoint(side, [0, v], 0, [37, 53])))).toBe(0)
            for (const u of [0, 0.25, 0.5, 0.75, 1]) {
              const pos = flagClothPoint(side, [u, v], phase, [37, 53])
              expect(cloth.geometry.boundingBox!.containsPoint(point.fromArray(pos))).toBe(true)
              expect(flagClothPoint(side, [u, v], phase + 7200, [37, 53])).toEqual(pos)
            }
          }
          ends.push(flagClothPoint(side, [1, 0.52], phase, [37, 53])[2])
        }
        expect(Math.max(...ends) - Math.min(...ends)).toBeGreaterThan(0.6)
      } finally {
        cloth.dispose()
      }
    }
  })

  it('keeps both coastal layouts grounded and clear of the complete landing envelopes', () => {
    const { layouts, shapes } = coastalFragments()
    const movements = getLandscapeMovementReservations().filter((r) => r.id.includes('lcac') || r.id.includes('lav') || r.id.startsWith('6b-full-'))
    const tracks = [createLandingTrackGeometry(0), createLandingTrackGeometry(1)]
    tracks.forEach(({ geometry }) => geometry.computeBoundingBox())
    try {
      expect(movements.length).toBeGreaterThanOrEqual(12)
      for (const site of layouts) {
        expect(site.parts.length).toBeGreaterThan(20)
        for (const piece of site.parts) {
          const center = footprintCenter(piece)
          const corners = cornerSamples(piece)
          const radius = Math.max(...corners.map((p) => Math.hypot(p.x - center.x, p.z - center.z)))
          expect(
            movements.some((r) => intersectsReservation(center.x, center.z, radius, r)),
            site.id,
          ).toBe(false)
          expect(
            tracks.some(({ geometry }) => geometry.boundingBox!.distanceToPoint(center) < radius),
            site.id,
          ).toBe(false)
          expect(corners.every((p) => pointInPolygon(p.x, p.z, site.outline) && distanceToPolyline(p.x, p.z, MAINLAND_POLYGON_XZ.slice(3, 12)) > 35)).toBe(true)
          expect(Math.min(...corners.map((p) => p.y - getLandingSupportHeight(p.x, p.z)))).toBeLessThan(0.05)
          expect(Math.max(...corners.map((p) => p.y - getLandingSupportHeight(p.x, p.z)))).toBeGreaterThan(0.03)
        }
      }
    } finally {
      tracks.forEach(({ geometry }) => geometry.dispose())
      layouts.forEach((site) => site.stain.dispose())
      shapes.forEach((g) => g.dispose())
    }
  })
})
