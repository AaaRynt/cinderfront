import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import type { WorldPosition, XZPoint } from '../worldData'
import type { FenceRun } from './boundaryLayout'
import type { Fixture, HeightAt } from './fixtures'

import { applyDawnHaze } from '../../lighting/dawn'
import { addShaderCode, extendMaterialShader } from '../../materials/shaderExtensions'
import { stepFrom } from './boundaryLayout'
import { bar, fixture } from './fixtures'

const coordinatesAt = (p: XZPoint, y: number): WorldPosition => [p[0], y, p[1]]
export const WIRE_DRAW_DISTANCE = 460

/** Every run ends at a corner or opening. Closely spaced entry bays keep
 * their own braces. Intermediate wire and rail stations fit steep grades. */
export function fittedFence(runs: readonly FenceRun[], heightAt: HeightAt, height: number, courtyard = false) {
  const frame: Fixture[] = []
  const supports: XZPoint[] = []
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const posts = new Set<string>()
  for (const run of runs) {
    const distance = Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1])
    const axis: XZPoint = [(run.b[0] - run.a[0]) / distance, (run.b[1] - run.a[1]) / distance]
    const at = (d: number): XZPoint => stepFrom(run.a, axis, d)
    const nearOpening = (d: number) => (run.startsAtOpening && d < 43) || (run.endsAtOpening && distance - d < 43)
    const divisions = new Set([0, distance])
    if (run.startsAtOpening) divisions.add(Math.min(42, distance))
    if (run.endsAtOpening) divisions.add(Math.max(0, distance - 42))
    const intervals = [...divisions].sort((a, b) => a - b)
    const stations = [0]
    for (let i = 1; i < intervals.length; i++) {
      const from = intervals[i - 1]!,
        to = intervals[i]!
      const count = Math.ceil((to - from) / (courtyard ? 5.2 : nearOpening((from + to) / 2) ? 7.5 : 16))
      for (let j = 1; j <= count; j++) stations.push(from + ((to - from) * j) / count)
    }
    for (const [i, d] of stations.entries()) {
      const p = at(d),
        y = heightAt(...p)
      const key = p.map((v) => v.toFixed(3)).join('/')
      if (!posts.has(key)) {
        const thick = nearOpening(d) ? 0.2 : 0.155
        frame.push(fixture('fence', coordinatesAt(p, y + height * 0.5 - 0.1), [thick, height + 0.33, thick], 0, nearOpening(d) ? '#bdd0c3' : '#a8aea2'))
        posts.add(key)
        supports.push(p)
      }
      if (i === 0) continue
      const start = stations[i - 1]!
      const detailed = nearOpening((start + d) * 0.5) || courtyard
      const row = [start]
      const refine = (a: number, b: number, depth: number) => {
        const middle = (a + b) * 0.5
        const discontinuity = Math.abs(heightAt(...at(middle)) - (heightAt(...at(a)) + heightAt(...at(b))) * 0.5)
        if (depth && discontinuity > 0.14) {
          refine(a, middle, depth - 1)
          refine(middle, b, depth - 1)
        } else row.push(b)
      }
      refine(start, d, 2)
      let previousA = position.length / 3
      for (const [j, meter] of row.entries()) {
        const local = at(meter),
          floor = heightAt(...local)
        position.push(...coordinatesAt(local, floor + 0.1), ...coordinatesAt(local, floor + height - 0.035))
        uv.push(meter, 0.1, meter, height - 0.035)
        if (j === 0) continue
        const prev = at(row[j - 1]!),
          prevY = heightAt(...prev)
        frame.push(bar('fence', coordinatesAt(prev, prevY + height), coordinatesAt(local, floor + height), detailed ? 0.105 : 0.077, '#a6b1a6'))
        if (detailed) frame.push(bar('fence', coordinatesAt(prev, prevY + 0.22), coordinatesAt(local, floor + 0.22), 0.065, '#9aa392'))
        index.push(previousA, previousA + 2, previousA + 1, previousA + 1, previousA + 2, previousA + 3)
        previousA += 2
      }
      if (detailed && i % 3 === 1 && d - start > 2.2) {
        const foot = at(Math.min(d - 0.16, start + 1.7))
        frame.push(bar('fence', coordinatesAt(at(start), heightAt(...at(start)) + height * 0.74), coordinatesAt(foot, heightAt(...foot) + 0.24), 0.086))
      }
    }
  }

  const wire = new BufferGeometry()
  wire.setAttribute('position', new Float32BufferAttribute(position, 3))
  wire.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  wire.setIndex(index)
  wire.computeVertexNormals()
  wire.computeBoundingSphere()
  return { frame, wire, supports }
}

export function galvanizedWireMaterial() {
  const material = new MeshStandardMaterial({ color: '#8d968a', metalness: 0.18, roughness: 0.82, side: DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true })
  return applyDawnHaze(
    extendMaterialShader(material, 'galvanized-wire', (shader) => {
      shader.vertexShader = addShaderCode(shader.vertexShader, 'common', 'varying vec2 vFenceMeters;')
      shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', 'vFenceMeters = uv;')
      shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', 'varying vec2 vFenceMeters;')
      shader.fragmentShader = addShaderCode(
        shader.fragmentShader,
        'alphamap_fragment',
        /* glsl */ `
      vec2 weave = vec2(vFenceMeters.x + vFenceMeters.y, vFenceMeters.x - vFenceMeters.y) / .36;
      vec2 filterWidth = max(fwidth(weave),vec2(.001));
      vec2 strand = abs(fract(weave + .5) - .5);
      vec2 coverage = (1. - smoothstep(vec2(.031), vec2(.031) + filterWidth * .65, strand))
        * min(vec2(1.), .10 / filterWidth);
      float resolve = 1. - smoothstep(.30,1.2,max(filterWidth.x,filterWidth.y));
      float distanceFade = 1. - smoothstep(190.,${WIRE_DRAW_DISTANCE.toFixed(1)},length(vViewPosition));
      diffuseColor.a *= max(coverage.x,coverage.y) * resolve * distanceFade * .88;
      if (diffuseColor.a < .009) discard;
    `,
      )
    }),
  )
}
