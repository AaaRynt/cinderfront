import type { WorldPosition, XZPoint } from '../worldData'
import type { FacilityOpening } from './boundaryLayout'
import type { Fixture, HeightAt } from './fixtures'

import { INDUSTRIAL_FEATURES } from '../stage2/stage2Data'
import { getTerrainHeight, pointInPolygon } from '../stage2/terrainModel'
import { APRON_HEIGHT_OFFSET } from '../stage10b/serviceLayout'
import { HARBOR_FLAG_POLE, POST_EDGE_ALLOWANCE, stepFrom } from './boundaryLayout'
import { bar, fittedPad, fixture } from './fixtures'

const gravel = '#a7a087'
const galvanized = '#a3b5ab'
const rust = '#a07954'
const amber = '#e5c57e'

export const courtyardHeight: HeightAt = (x, z) => getTerrainHeight(x, z) + APRON_HEIGHT_OFFSET

export function districtFenceHeight(index: number): HeightAt {
  if (index === 2) return getTerrainHeight
  const footprint = index === 0 ? INDUSTRIAL_FEATURES.fuelCompound : INDUSTRIAL_FEATURES.ammunitionCompound
  const clearance = index === 0 ? 0.3 : 0.32
  return (x, z) => getTerrainHeight(x, z) + (pointInPolygon(x, z, footprint) ? clearance : 0)
}

export type EntrySignLabel = 'fuel' | 'ammunition' | 'radar' | 'rail' | 'rack' | 'buried' | 'feeder' | 'courtyard'
export type EntrySign = { label: EntrySignLabel; position: WorldPosition; along: XZPoint; size: XZPoint }
export type ThresholdMark = { route: string; center: XZPoint; axis: XZPoint; size: XZPoint; tint: string }
export type Footing = { point: XZPoint; size: XZPoint; axis: XZPoint; bottom: number; top: number }

const pointAt = (p: XZPoint, y: number): WorldPosition => [p[0], y, p[1]]
const crossOf = ([x, z]: XZPoint): XZPoint => [-z, x]

export function gateParts(opening: FacilityOpening, dressed: boolean, yard = false, ground: HeightAt = yard ? courtyardHeight : getTerrainHeight) {
  const { style, along, center, cutWidth, routeAxis } = opening
  const across = crossOf(routeAxis)
  const yaw = -Math.atan2(along[1], along[0])
  const parts: Fixture[] = []
  const marks: ThresholdMark[] = []
  const signs: EntrySign[] = []
  const feet: Footing[] = []
  const movingLane = ['fuel', 'road', 'ammunition', 'radar', 'courtyard'].includes(style) && opening.corridorWidth >= 5.6
  const major = style === 'fuel' || style === 'ammunition' || style === 'radar'
  const gateHeight = dressed && major ? (style === 'fuel' ? 6.6 : style === 'ammunition' ? 4.3 : 3.5) : yard ? 2.5 : 2.94
  const rim = cutWidth / 2

  for (const side of [-1, 1]) {
    const foundationPoint = stepFrom(center, along, side * rim)
    const baseWidth = Math.min(2 * POST_EDGE_ALLOWANCE - 0.06, 0.91)
    const size: XZPoint = [baseWidth, style === 'fuel' ? 1.45 : 0.89]
    const pad = fittedPad('weatheredConcrete', foundationPoint, size, along, ground, 0.18, '#bdb79e')
    parts.push(pad.part)
    feet.push({ point: foundationPoint, size, axis: along, bottom: pad.bottom, top: pad.top })
    const structuralSize = major && dressed ? 0.54 : 0.29
    parts.push(fixture('paintedSteel', pointAt(foundationPoint, pad.top + gateHeight * 0.5), [structuralSize, gateHeight, major ? 0.51 : 0.34], yaw, style === 'fuel' ? '#a7b5a8' : '#acb9a1'))
    parts.push(fixture('steel', pointAt(foundationPoint, pad.top + gateHeight + 0.04), [structuralSize + 0.12, 0.1, 0.56], yaw, galvanized))

    if (!dressed) continue
    // Open leaves sit parallel to the fence on the shoulders of the approach.
    // The two close fuel junctions retain both clear envelopes.
    if (movingLane) {
      const wing = Math.min(style === 'fuel' ? 5.9 : 4.5, opening.clearWidth * 0.44)
      const end = stepFrom(foundationPoint, along, side * wing)
      const endY = ground(...end) + 0.26
      const railStartY = pad.top + 0.12
      const isAmmo = style === 'ammunition'
      if (isAmmo) {
        const centerWing = stepFrom(foundationPoint, along, side * wing * 0.51)
        const seat = fittedPad('weatheredConcrete', centerWing, [wing, 0.45], along, ground, 0.86, '#b4ac96')
        parts.push(seat.part)
      }
      for (const offset of [0, 1.69]) parts.push(bar('paintedSteel', pointAt(foundationPoint, railStartY + offset), pointAt(end, endY + offset), 0.13, galvanized))
      parts.push(bar('paintedSteel', pointAt(foundationPoint, railStartY), pointAt(end, endY + 1.69), 0.083))
      parts.push(bar('steel', pointAt(end, endY), pointAt(end, endY + 1.69), 0.12))

      const guardPoint = stepFrom(foundationPoint, along, side * 0.62)
      const bollard = stepFrom(guardPoint, routeAxis, -(yard ? 2.1 : 1.8))
      const bottom = ground(...bollard)
      parts.push(fixture('paintedSteel', pointAt(bollard, bottom + 0.65), [0.17, 1.42, 0.17], yaw, '#e1b66e'))
      parts.push(fixture('darkSteel', pointAt(bollard, bottom + 0.95), [0.185, 0.17, 0.185], yaw, '#67726d'))
    }
  }

  if (dressed && style === 'fuel') {
    const [a, b] = feet
    const beamY = Math.max(a!.top, b!.top) + gateHeight - 0.12
    parts.push(fixture('paintedSteel', pointAt(center, beamY), [cutWidth + 0.66, 0.58, 0.68], yaw, '#a5b5a5'))
    parts.push(fixture('darkSteel', pointAt(center, beamY - 0.34), [cutWidth + 0.5, 0.12, 0.48], yaw, rust))
    signs.push({ label: 'fuel', position: pointAt(center, beamY + 0.91), along, size: [8.2, 1.3] })
  } else if (dressed && style !== 'road' && (!yard || movingLane)) {
    const fixed = feet[0]!
    const signStem = stepFrom(fixed.point, along, -(style === 'ammunition' ? 2.1 : 1.45))
    const label = style as Exclude<EntrySignLabel, 'fuel'>
    const height = style === 'ammunition' ? 2.85 : yard ? 2.37 : style === 'radar' ? 2.65 : 1.87
    const y = ground(...signStem)
    const width = style === 'ammunition' ? 4.2 : style === 'radar' ? 3.25 : yard ? 2.9 : 2.65
    const stand = fittedPad('weatheredConcrete', signStem, [1.1, 0.84], along, ground, 0.13, '#aaa68e')
    parts.push(stand.part, fixture('paintedSteel', pointAt(signStem, (stand.top + y + height) * 0.5), [0.17, y + height - stand.top, 0.15], yaw, galvanized))
    signs.push({ label, position: pointAt(signStem, y + height), along, size: [width, style === 'ammunition' ? 0.91 : 0.72] })
  }

  if (dressed && movingLane) {
    const usable = opening.corridorWidth
    const mark = (p: XZPoint, width: number, length: number, tint: string) => marks.push({ route: opening.route, center: p, axis: routeAxis, size: [width, length], tint })
    for (const side of [-1, 1]) {
      const lip = stepFrom(center, across, side * usable * 0.37)
      mark(stepFrom(lip, routeAxis, -3.1), 0.39, yard ? 3.4 : 4.8, gravel)
      mark(stepFrom(center, across, side * usable * 0.22), usable * 0.25, 0.25, style === 'radar' ? gravel : amber)
    }
    // A burnished threshold in the vehicle lane uses the existing road grade.
    mark(stepFrom(center, routeAxis, 0.83), usable * 0.9, 1.15, yard ? '#696057' : '#5e5c4e')
  }

  return { parts, marks, signs, feet }
}

export function courtyardAccessories() {
  const parts: Fixture[] = []
  for (const [x, z, length, yaw] of [
    [-3020, 4409.8, 5.6, 0.0],
    [-3107.8, 4458, 7.5, Math.PI / 2],
    [-3076, 4474.8, 8.6, 0],
  ] as const) {
    const pad = fittedPad('weatheredConcrete', [x, z], [length, 0.44], [Math.cos(yaw), Math.sin(yaw)], courtyardHeight, 0.61, '#aaa593')
    parts.push(pad.part)
  }
  // Service storage sits against the western return and behind the workshop.
  const storage = fittedPad('weatheredConcrete', [-3102.7, 4467.9], [5.4, 2.8], [1, 0], courtyardHeight, 0.12, '#9b9482')
  parts.push(storage.part)
  for (const [x, tint] of [
    [-3104, '#848a72'],
    [-3101.8, '#77867b'],
  ] as const) {
    parts.push(fixture('paintedSteel', [x, storage.top + 0.62, 4468], [1.83, 1.24, 1.32], 0, tint), fixture('darkSteel', [x, storage.top + 1.29, 4468.06], [1.93, 0.13, 1.45], 0, '#8a867d'), fixture('steel', [x, storage.top + 0.82, 4467.27], [1.2, 0.09, 0.14], 0, galvanized))
  }
  for (const [x, z] of [
    [-3024.2, 4425.7],
    [-3024.4, 4428.1],
    [-3043.2, 4454.3],
  ] as const) {
    const floor = courtyardHeight(x, z)
    parts.push(fixture('paintedSteel', [x, floor + 0.5, z], [0.15, 1.15, 0.15], 0, '#e5bf78'), fixture('darkSteel', [x, floor + 0.69, z], [0.162, 0.22, 0.162], 0, '#858579'))
  }
  const pole = fittedPad('weatheredConcrete', HARBOR_FLAG_POLE, [0.74, 0.74], [1, 0], courtyardHeight, 0.15)
  const poleHeight = 8.45
  parts.push(pole.part)
  parts.push(fixture('steel', pointAt(HARBOR_FLAG_POLE, pole.top + poleHeight * 0.5), [0.15, poleHeight, 0.15], 0, galvanized))
  const flag: WorldPosition = pointAt(HARBOR_FLAG_POLE, pole.top + poleHeight - 0.04)
  return { parts, flag }
}
