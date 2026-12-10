import { createHash } from 'node:crypto'
import { Float32BufferAttribute, MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import { DAWN, DAWN_SKY_GLSL } from '@/scene/lighting/dawn'
import { deriveLandingCraft } from '@/simulation/landingCraft'
import { LAV_IDS, LCAC_IDS } from '@/simulation/landingCraftData'
import { deriveRuntimeLavPayload } from '@/simulation/lavAftermath'
import { deriveLavNearKinematics } from '@/simulation/lavDeployment'
import { STAGE10C_REVIEWED_SOURCES } from '@/test/stage10cReviewedSources'
import { beforeStage10dSource } from '@/test/stage10dReviewedSources'

import { LANDING_FOAM_RESERVATIONS } from '../landing/landingReservations'
import { getLandingGroundHeight, getLandingSupportHeight } from '../landing/landingTerrain'
import { isNewLandscapeAllowed } from '../landscape/landscapeReservations'
import { MEAN_SEA_LEVEL } from '../stage4c/coastalWater'
import { intersectsReservation } from '../stage4c/spatialReservations'
import { createEastSurfGeometry, sampleSurf, WEST_SURF } from '../stage8b/surf'
import { createFrontagePebbles } from './frontagePebbles'
import { createLandingTrackGeometry, sampleLandingTracks } from './landingTracks'

describe('Stage 10C dawn and landing frontage', () => {
  it('pins the presentation exceptions without extending them to the map or runtime', () => {
    expect(Object.keys(STAGE10C_REVIEWED_SOURCES).length).toBeGreaterThan(0)
    for (const [path, digest] of Object.entries(STAGE10C_REVIEWED_SOURCES)) {
      expect(path).toMatch(/^src\/scene\//)
      expect(createHash('sha256').update(beforeStage10dSource(path)).digest('hex'), path).toBe(digest)
    }
  })

  it('uses the same normalized low sun in the sky and water', () => {
    expect(DAWN.sun.length()).toBeCloseTo(1, 12)
    expect(MathUtils.radToDeg(Math.asin(DAWN.sun.y))).toBeCloseTo(12.4, 8)
    expect(DAWN.sun.x / DAWN.sun.z).toBeCloseTo(6800 / 5900, 8)
    expect(DAWN_SKY_GLSL).toContain(
      DAWN.sun
        .toArray()
        .map((value) => value.toFixed(8))
        .join(','),
    )
  })

  it('keeps west wash fitted to the graded beach outside the craft sweep', () => {
    for (const wet of [true, false]) {
      const geometry = createEastSurfGeometry(wet, 'west')
      const positions = geometry.getAttribute('position')
      const uv = geometry.getAttribute('uv')
      try {
        expect(geometry.index!.count).toBeGreaterThan(2000)
        const reserved: number[] = []
        let liftError = 0
        for (let i = 0; i < positions.count; i++) {
          const x = positions.getX(i),
            z = positions.getZ(i)
          const d = uv.getY(i)
          if (LANDING_FOAM_RESERVATIONS.some((r) => intersectsReservation(x, z, 0.68, r))) reserved.push(i)
          const height = d <= 0 ? MEAN_SEA_LEVEL : Math.max(MEAN_SEA_LEVEL, getLandingGroundHeight(x, z))
          liftError = Math.max(liftError, Math.abs(positions.getY(i) - height - WEST_SURF.drapeLift))
        }
        expect(reserved).toEqual([])
        expect(liftError).toBeLessThan(0.001)
      } finally {
        geometry.dispose()
      }
    }
    for (const u of [0.05, 0.53, 0.95]) {
      const phases = Array.from({ length: 32 }, (_, i) => sampleSurf(u, i / 4, 'west'))
      expect(phases.some((phase) => phase.swell > 0.8 && phase.front < -15)).toBe(true)
      expect(phases.some((phase) => phase.breaking > 0.8 && phase.front < 2)).toBe(true)
      expect(phases.some((phase) => phase.wash > 0.8 && phase.front > 5)).toBe(true)
      expect(phases.some((phase) => phase.damp > 0.8 && phase.phase > 0.91)).toBe(true)
      expect(sampleSurf(u, 155.5, 'west')).toEqual(sampleSurf(u, 7355.5, 'west'))
    }
  })

  it('only lays traces behind real moving ground contacts, into both exit roads', () => {
    for (const [group, craftId] of LCAC_IDS.entries()) {
      const craft = deriveLandingCraft(craftId, 180)
      const runs = sampleLandingTracks(group)
      const { firstAt, geometry } = createLandingTrackGeometry(group)
      try {
        for (const [side, run] of runs.entries()) {
          const contacts = run.filter((point) => point !== null)
          expect(contacts.length).toBeGreaterThan(110)
          expect(contacts.at(-1)!.time).toBeGreaterThan(180)
          expect(contacts.at(-1)!.travel).toBeGreaterThan(110)
          for (const p of contacts.filter((_, i) => i % 23 === 0)) {
            const state = p.time <= 180 ? deriveLavNearKinematics(group, 0, p.time) : deriveRuntimeLavPayload(craft, LAV_IDS[group * 4]!, 0, p.time)
            const wheel = state.wheels.find((w) => w.axle === 0 && w.side === (side === 0 ? -1 : 1))!
            expect(wheel.surface).toBe('ground')
            expect([p.x, p.z]).toEqual([wheel.contact.x, wheel.contact.z])
          }
        }
        const positions = geometry.getAttribute('position')
        const history = geometry.getAttribute('trackHistory') as Float32BufferAttribute
        expect(geometry.index!.count).toBeLessThan(5700)
        const first = new Vector3().fromBufferAttribute(positions, geometry.index!.getX(0))
        const a = new Vector3().fromBufferAttribute(positions, geometry.index!.getX(1)).sub(first)
        const b = new Vector3().fromBufferAttribute(positions, geometry.index!.getX(2)).sub(first)
        expect(a.cross(b).y).toBeGreaterThan(0)
        expect(Array.from({ length: history.count }, (_, i) => history.getW(i)).some((surface) => surface > 0.5)).toBe(true)
        expect(firstAt).toBeGreaterThan(group === 0 ? 160 : 166)
        let fitError = 0
        for (let i = 0; i < positions.count; i++) {
          fitError = Math.max(fitError, Math.abs(positions.getY(i) - getLandingSupportHeight(positions.getX(i), positions.getZ(i)) - 0.014))
        }
        expect(fitError).toBeLessThan(0.001)
        expect(Math.min(...Array.from({ length: history.count }, (_, i) => history.getX(i)))).toBeCloseTo(firstAt, 4)
        expect(geometry.attributes.position.count).toBe(history.count)
      } finally {
        geometry.dispose()
      }
    }
  })

  it('places a limited pebble batch beyond the movement envelopes on both fronts', () => {
    const { shape, matrices } = createFrontagePebbles()
    try {
      expect(matrices.length).toBeGreaterThan(12)
      expect(matrices.length).toBeLessThanOrEqual(52)
      expect(matrices.some(({ elements }) => elements[12]! < 4500)).toBe(true)
      expect(matrices.some(({ elements }) => elements[12]! > 5300)).toBe(true)
      for (const { elements } of matrices) expect(isNewLandscapeAllowed(elements[12]!, elements[14]!, Math.hypot(elements[0]!, elements[8]!) * 1.12)).toBe(true)
    } finally {
      shape.dispose()
    }
  })
})
