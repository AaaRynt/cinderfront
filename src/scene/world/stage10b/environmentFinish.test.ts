import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Matrix4, ShaderLib, Vector3, type WebGLRenderer } from 'three'
import { describe, expect, it } from 'vitest'

import { withoutHarborServiceAdditions } from '@/test/stage10bMapReview'
import { STAGE10B_REVIEWED_SOURCES } from '@/test/stage10bReviewedSources'
import { beforeStage10cSource } from '@/test/stage10cReviewedSources'

import { getLandingSupportHeight } from '../landing/landingTerrain'
import { createTreeGeometry } from '../landscape/landscapeGeometry'
import { isNewLandscapeAllowed } from '../landscape/landscapeReservations'
import { getLandscapeMovementReservations } from '../landscape/landscapeReservations'
import { HARBOR_FEATURES } from '../stage2/stage2Data'
import { createStage2Materials } from '../stage2/stage2Materials'
import { pointInPolygon } from '../stage2/terrainModel'
import { intersectsReservation } from '../stage4c/spatialReservations'
import { maxWindDisplacement, WIND_DIRECTION, windTipWeight, type PlantWindKind } from '../stage8b/wind'
import { CREEK_CROSSING_Z, creekSection } from '../stage10a/coastalCreek'
import { createHabitatBatches } from '../stage10a/groundCover'
import { harborServiceLayout } from './serviceBuildings'
import { ACCOMMODATION, UTILITY_YARD } from './serviceLayout'

describe('Stage 10B mounted environment inputs', () => {
  it('pins the reviewed inputs that supersede historical source hashes', () => {
    for (const [path, digest] of Object.entries(STAGE10B_REVIEWED_SOURCES)) {
      expect(createHash('sha256').update(beforeStage10cSource(path)).digest('hex'), path).toBe(digest)
    }
  })

  it('changes only two physical map records and maps both service footprints to the original apron', () => {
    const yaml = readFileSync('assets/map/map-spec.yaml', 'utf8')
    const svg = readFileSync('assets/map/map-layout.svg', 'utf8')
    for (const [path, source] of [
      ['assets/map/map-spec.yaml', yaml],
      ['assets/map/map-layout.svg', svg],
    ] as const) {
      expect(withoutHarborServiceAdditions(path, source)).toBe(execFileSync('git', ['show', 'bf72c8d:' + path], { encoding: 'utf8' }))
    }
    const apron = HARBOR_FEATURES.aprons[0]!
    for (const [id, building] of [
      ['harbor_maintenance_accommodation', ACCOMMODATION],
      ['harbor_maintenance_utilities', UTILITY_YARD],
    ] as const) {
      const record = yaml.split('    - id: ' + id + '\n')[1]!.split('    - id:')[0]!
      const boundary: [number, number][] = JSON.parse(record.match(/polygon_xz: (\[.*\])/)![1]!)
      expect(boundary.every(([x, z]) => pointInPolygon(x, z, apron.points))).toBe(true)
      expect(pointInPolygon(building.x, building.z, boundary)).toBe(true)
      expect(svg).toContain(`id="${id}"><polygon points="${boundary.map((point) => point.join(',')).join(' ')}"`)
    }
    const sweeps = getLandscapeMovementReservations()
    for (const {
      position: [x, , z],
      size: [width, , depth],
    } of harborServiceLayout().parts) {
      expect(sweeps.some((sweep) => intersectsReservation(x, z, Math.hypot(width, depth) / 2, sweep))).toBe(false)
    }
  })

  it('keeps the atlas, relief and material channels through composed landscape, paving and traffic wear', () => {
    const materials = createStage2Materials()
    try {
      for (const [name, wear] of [
        ['asphalt', 'float wheelWear'],
        ['hardstand', 'float jointDistance'],
        ['linedRunoff', 'float crossM'],
        ['terrain', 'float dampBank'],
      ] as const) {
        const material = materials[name]
        const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as Parameters<typeof material.onBeforeCompile>[0]
        material.onBeforeCompile(shader, {} as WebGLRenderer)
        expect(shader.uniforms.uFinishColor?.value.name).toBe('cinderfront-surface-albedo')
        expect(shader.fragmentShader.indexOf(wear)).toBeGreaterThan(shader.fragmentShader.indexOf('vec4 finishRelief'))
        expect(shader.fragmentShader.match(/vec3 finishNormal\(/g)).toHaveLength(1)
        expect(shader.fragmentShader).toContain('normal = finishNormal')
        expect(shader.fragmentShader).toContain('1.-smoothstep(.1,.68,footprint)')
        expect(shader.vertexShader).toContain('finishBasis *= mat3(instanceMatrix)')
      }
      expect(materials.dryWash.customProgramCacheKey()).not.toBe(materials.linedRunoff.customProgramCacheKey())
      expect(materials.serviceGlass.transparent).toBe(false)
    } finally {
      Object.values(materials).forEach((material) => material.dispose())
    }
  })

  it('roots the different tree forms and contains full habitat bend outside the swept routes and gauge access', () => {
    const dry = createTreeGeometry('wind', 1)
    const riparian = createTreeGeometry('riparian', 1)
    const clock = { value: 0 }
    const batches = createHabitatBatches(clock)
    try {
      expect(riparian.leaves.boundingBox!.max.y).toBeGreaterThan(dry.leaves.boundingBox!.max.y)
      expect(riparian.leaves.getAttribute('position').count).toBeGreaterThan(dry.leaves.getAttribute('position').count)
      const matrix = new Matrix4()
      const position = new Vector3()
      const bent = new Vector3()
      const drift = new Vector3()
      const crossing = creekSection(CREEK_CROSSING_Z)
      for (const mesh of batches.meshes) {
        const [, habitat, kind] = mesh.name.split('-')
        const wind = kind === 'tree' ? (habitat === 'creek' ? 'riparian' : 'sheltered') : kind === 'stone' ? undefined : (kind as PlantWindKind)
        const attribute = mesh.geometry.getAttribute('position')
        mesh.geometry.computeBoundingBox()
        const floor = mesh.geometry.boundingBox!.min.y
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          const x = matrix.elements[12]!
          const z = matrix.elements[14]!
          let radius = 0
          let gap = -Infinity
          for (let j = 0; j < attribute.count; j++) {
            position.fromBufferAttribute(attribute, j).applyMatrix4(matrix)
            const y = attribute.getY(j)
            const motion = wind ? windTipWeight(wind, y) * maxWindDisplacement(wind) : 0
            bent.copy(position).add(drift.set(motion * WIND_DIRECTION[0], 0, motion * WIND_DIRECTION[1]))
            if (y <= floor + 0.00001) {
              gap = Math.max(gap, position.y - getLandingSupportHeight(position.x, position.z))
              expect(motion).toBe(0)
            }
            expect(mesh.boundingBox!.containsPoint(bent)).toBe(true)
            radius = Math.max(radius, Math.hypot(position.x - x, position.z - z), Math.hypot(bent.x - x, bent.z - z))
          }
          expect(gap).toBeLessThanOrEqual(0.0001)
          expect(isNewLandscapeAllowed(x, z, radius)).toBe(true)
          if (habitat === 'creek') expect(Math.abs(z - crossing.z) - radius).toBeGreaterThan(2.5)
        }
      }
    } finally {
      batches.dispose()
      for (const tree of [dry, riparian]) {
        tree.wood.dispose()
        tree.leaves.dispose()
      }
    }
  }, 12_000)
})
