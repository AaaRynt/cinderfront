import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import { beforeTerrainAndServiceAdditions } from '../../../test/stage10aTerrainReview'
import { createLandingMainlandGeometry } from '../landing/landingTerrain'
import { getLandscapeMovementReservations } from '../landscape/landscapeReservations'
import { getMapTerrainHeight, getTerrainHeight, terrainCreekRows } from '../stage2/terrainModel'
import { intersectsReservation } from '../stage4c/spatialReservations'
import { fuelBlastAge, fuelBlastEnvelope, fuelResponseAt } from '../stage8c/fuelBlast'
import { FUEL_VERGE_PLANTS, fullStrengthTipM } from '../stage8c/fuelPlantLayout'
import { creekBankX, creekSection, CREEK_PATCH, CREEK_CROSSING_Z, CREEK_HEAD_Z, CREEK_OUTLET, CREEK_STATIONS } from './coastalCreek'
import { crossingParts, harborServiceParts, roadsideParts } from './serviceSites'

describe('West Bluff Creek', () => {
  it('matches the mapped reach and retains prior map records outside reviewed additions', () => {
    for (const path of ['assets/map/map-spec.yaml', 'assets/map/map-layout.svg']) {
      const source = readFileSync(path, 'utf8')
      expect(beforeTerrainAndServiceAdditions(path, source)).toBe(execFileSync('git', ['show', '9f62001:' + path], { encoding: 'utf8' }))
      if (path.endsWith('.yaml')) expect(JSON.parse(source.match(/stations_xz_water_halfwidth_m: (\[.*\])/)![1]!)).toEqual(CREEK_STATIONS)
      else for (const [x, z] of CREEK_STATIONS) expect(source).toContain(x + ',' + z)
    }
  })
  it('carries surface and bed downhill from the toe seep to sea with two rising banks', () => {
    let lastBed = Infinity,
      lastWater = Infinity
    for (let z = CREEK_HEAD_Z; z >= CREEK_OUTLET[1]; z--) {
      const s = creekSection(z),
        bed = getTerrainHeight(s.x, z)
      expect(s.water).toBeLessThan(lastWater)
      expect(bed).toBeLessThan(lastBed)
      expect(s.water - bed).toBeGreaterThan(0.32)
      expect(getMapTerrainHeight(s.x, z)).toBe(bed)
      for (const side of [-1, 1]) expect(getTerrainHeight(creekBankX(s, side, 1.45), z)).toBeGreaterThan(s.water)
      lastBed = bed
      lastWater = s.water
    }
    expect(lastWater).toBeCloseTo(-0.12, 9)
  })
  it('joins the original presented planes across the four patch edges', () => {
    const { west, east, south, north } = CREEK_PATCH,
      epsilon = 0.00001
    const check = (x: number, z: number, dx: number, dz: number) => {
      expect(Math.abs(getTerrainHeight(x + dx, z + dz) - getTerrainHeight(x - dx, z - dz))).toBeLessThan(0.00005)
    }
    for (let z = south; z <= north; z += 0.75) {
      check(west, z, epsilon, 0)
      check(east, z, epsilon, 0)
    }
    for (let x = west; x <= east; x += 0.75) {
      check(x, south, 0, epsilon)
      check(x, north, 0, epsilon)
    }
  })
  it('agrees with the actual mainland triangles on bends, banks, deck and outer joins', () => {
    const geometry = createLandingMainlandGeometry(),
      material = new MeshBasicMaterial(),
      mesh = new Mesh(geometry, material)
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    const rows = terrainCreekRows()
    const stations = [-2426.35, -2515.7, CREEK_CROSSING_Z, -2633.14, -2794.7, -2950.7]
    try {
      for (const z of stations) {
        const s = creekSection(z)
        for (const x of [2725.01, creekBankX(s, -1, 1.65), s.x + 0.19, creekBankX(s, 1, 1.18), 2949.99]) {
          ray.ray.origin.set(x, 260, z)
          const hit = ray.intersectObject(mesh)[0]
          expect(hit).toBeDefined()
          expect(Math.abs(hit!.point.y - getTerrainHeight(x, z))).toBeLessThan(0.0004)
        }
      }
      for (const row of rows) expect(row.xs.slice(1).every((x, i) => x > row.xs[i]!)).toBe(true)
    } finally {
      geometry.dispose()
      material.dispose()
    }
  })
})

describe('Stage 10A placements', () => {
  it('keeps the complete fixed parts outside every sampled swept route', () => {
    const sweeps = getLandscapeMovementReservations()
    for (const part of [...harborServiceParts(), ...crossingParts(), ...roadsideParts('junction'), ...roadsideParts('wash')]) {
      const [x, , z] = part.position
      const radius = Math.hypot(part.size[0], part.size[2]) / 2
      expect(sweeps.filter((r) => intersectsReservation(x, z, radius, r)).map((r) => r.id)).toEqual([])
    }
  })
  it('orders new verge arrivals by distance and reproduces the pulse on backseek', () => {
    const labels = ['near-tufts', 'near-lee', 'middle-shelter', 'far-lee', 'outer-toe']
    const ranges = labels.map((label) => FUEL_VERGE_PLANTS.filter((p) => p.id.startsWith(label)).map((p) => fuelResponseAt(p.x, p.z, fullStrengthTipM(p)).arrivalAge))
    ranges.forEach((values, i) => {
      expect(values.length).toBeGreaterThan(3)
      if (i) expect(Math.min(...values)).toBeGreaterThan(Math.max(...ranges[i - 1]!))
    })
    expect(fuelBlastEnvelope(0.105, 'grass')).toBe(1)
    expect(fuelBlastEnvelope(0.105, 'scrub')).toBeGreaterThan(fuelBlastEnvelope(0.105, 'upright'))
    const sample = (time: number) =>
      FUEL_VERGE_PLANTS.map((p) => {
        const r = fuelResponseAt(p.x, p.z, fullStrengthTipM(p))
        return r.peakM * fuelBlastEnvelope(fuelBlastAge(time) - r.arrivalAge, p.kind, r.arrivalAge)
      })
    const during = sample(93.1)
    expect(during.some((v) => v < 0) && during.some((v) => v > 0)).toBe(true)
    for (const t of [97.1, 7200, 0, 91.9]) expect(sample(t).every((v) => v === 0)).toBe(true)
    expect(sample(93.1)).toEqual(during)
  })
})
