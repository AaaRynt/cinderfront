import { BufferGeometry, Float32BufferAttribute } from 'three'

import type { XZPoint } from '../worldData'
import type { Fixture } from './fixtures'

import { getLandingSupportHeight } from '../landing/landingTerrain'
import { fitLandscapeBase } from '../landscape/groundFit'
import { transformMatrix } from '../stage2/environment/primitiveLayout'
import { createDeterministicRandom } from '../stage2/environment/seededLayout'
import { BEACH_FEATURES } from '../stage2/stage2Data'
import { createTerrainSurfaceGeometry } from '../stage2/terrainGeometry'
import { bar } from './fixtures'

function chippedConcrete(seed: string) {
  const random = createDeterministicRandom(seed)
  const ring: XZPoint[] = [
    [-0.5, -0.36],
    [-0.32, -0.5],
    [0.32, -0.48],
    [0.5, -0.28],
    [0.43, 0.36],
    [0.19, 0.5],
    [-0.34, 0.46],
    [-0.5, 0.27],
  ]
  const positions = ring.flatMap(([x, z]) => [x, -0.5, z])
  positions.push(...ring.flatMap(([x, z]) => [x * (0.9 + random() * 0.1), 0.33 + random() * 0.17, z * (0.86 + random() * 0.14)]))
  const index = []
  const n = ring.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    index.push(i, n + i, j, j, n + i, n + j)
    if (i > 0 && i < n - 1) index.push(n, n + i + 1, n + i, 0, i, i + 1)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setIndex(index)
  const geometry = g.toNonIndexed()
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  g.dispose()
  return geometry
}

export const REMNANT_IDS = ['beach_defensive_remain_west', 'beach_defensive_remain_east'] as const

export function coastalFragments() {
  const shapes = [chippedConcrete('sea-bleached-coping'), chippedConcrete('torn-concrete-toe')]
  const layouts = REMNANT_IDS.map((id, i) => {
    const outline = BEACH_FEATURES.defensiveRemains[i]!
    const [x, z] = outline.reduce(([x, z], p) => [x + p[0] / outline.length, z + p[1] / outline.length], [0, 0])
    const random = createDeterministicRandom(id)
    const turn = i === 0 ? 0.24 : -0.36
    function local(a: number, b: number): XZPoint {
      return [x! + a * Math.cos(turn) + b * Math.sin(turn), z! - a * Math.sin(turn) + b * Math.cos(turn)]
    }
    const parts: Fixture[] = []
    function fragment(a: number, b: number, [w, h, d]: readonly [number, number, number], heading: number, burial: number, shapeIndex: number, tint: string) {
      const [p, q] = local(a, b)
      const base = transformMatrix([p, 0, q], [w, h, d], turn + heading)
      const shape = shapes[shapeIndex]!
      parts.push({ finish: 'concrete', matrix: fitLandscapeBase(shape, base, burial).matrix, shape, tint })
    }
    // Uneven surviving wall and broken return. All large faces remain inside
    // the existing mapped area with additional sand between sections.
    fragment(-18, 4, [17, 2.3, 4.1], 0.01, 0.19, 0, '#ded6c4')
    fragment(-2.3, 4.6, [10.2, 1.23, 3.6], -0.11, 0.34, 1, '#c6b9a3')
    fragment(10.9, 3.9, [12.2, 2.46, 4.6], 0.044, 0.26, 0, '#eae0d0')
    fragment(20.8, 10.5, [12.8, 2.04, 4.8], Math.PI * 0.51, 0.29, 1, '#cec3aa')
    fragment(21.6, 19.0, [7.2, 1.28, 4.3], Math.PI * 0.46, 0.36, 0, '#d7c9b7')
    fragment(-10.9, -1.0, [8.1, 0.94, 4.2], -0.4, 0.34, 1, '#cfc5b2')
    fragment(12.8, -6.1, [5.2, 1.31, 3.8], 0.63, 0.29, 1, '#c7bba6')
    for (let n = 0; n < 21; n++) {
      const a = -26 + random() * 51,
        d = -6 - random() * 11
      const scale = 0.42 + random() * 0.93
      fragment(a, d, [scale * 1.6, scale * 0.62, scale], random() * Math.PI, scale * 0.18, n % 2, n % 3 ? '#d1c7b5' : '#b6ab94')
    }
    for (const [a, d, heading] of [
      [-19, -17, 0.41],
      [3, -14, -0.14],
      [24, -9, 0.86],
    ] as const) {
      for (const bend of [-1, 1]) {
        const span = 4.6 + random() * 2.0
        const aa = heading + bend * 0.72
        const p = local(a + Math.cos(aa) * span * 0.5, d + Math.sin(aa) * span * 0.5)
        const q = local(a - Math.cos(aa) * span * 0.5, d - Math.sin(aa) * span * 0.5)
        parts.push(bar(bend > 0 ? 'steel' : 'darkSteel', [p[0], getLandingSupportHeight(...p) + 0.12, p[1]], [q[0], getLandingSupportHeight(...q) + 0.62 + random() * 0.27, q[1]], 0.25, bend > 0 ? '#d1a17c' : '#c49876'))
      }
    }

    const stain = createTerrainSurfaceGeometry([local(-34, -24), local(33, -24), local(38, 19), local(24, 29), local(-31, 26)], 0.017, 4.25)
    const coordinates: number[] = []
    const position = stain.getAttribute('position')
    for (let k = 0; k < position.count; k++) {
      const rx = position.getX(k) - x!,
        rz = position.getZ(k) - z!
      coordinates.push((rx * Math.cos(turn) - rz * Math.sin(turn)) / 36, (rx * Math.sin(turn) + rz * Math.cos(turn)) / 27)
    }
    stain.setAttribute('depositSpace', new Float32BufferAttribute(coordinates, 2))
    return { id, outline, parts, stain }
  })
  return { layouts, shapes }
}
