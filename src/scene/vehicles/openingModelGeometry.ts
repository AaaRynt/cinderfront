import { BufferAttribute, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point3 = readonly [number, number, number]

interface LoftOptions {
  readonly smooth?: boolean
  readonly inward?: boolean
  readonly openStart?: boolean
  readonly openEnd?: boolean
  readonly omit?: (span: number, edge: number) => boolean
}

/** Sweep equal-size outlines. Split the plate edges while smoothing along each strip. */
export function loft(outlines: readonly (readonly Point3[])[], { smooth = false, inward = false, openStart = false, openEnd = false, omit }: LoftOptions = {}) {
  const first = outlines[0]!
  const last = outlines.at(-1)!
  const sides = first.length
  const positions: number[] = []
  const indices: number[] = []
  const axis = new Vector3()
  const normal = new Vector3()
  const a = new Vector3()
  const b = new Vector3()
  for (let i = 0; i < sides; i++) {
    axis.add(a.fromArray(last[i]!)).sub(a.fromArray(first[i]!))
    normal.add(a.fromArray(first[i]!).cross(b.fromArray(first[(i + 1) % sides]!)))
  }
  const reversed = normal.dot(axis) < 0 !== inward
  const triangle = (a: number, b: number, c: number) => {
    if (reversed) indices.push(a, c, b)
    else indices.push(a, b, c)
  }
  const quad = (a: number, b: number, c: number, d: number) => {
    triangle(a, b, d)
    triangle(b, c, d)
  }
  if (smooth) {
    for (const ring of outlines) for (const vertex of ring) positions.push(...vertex)
    for (let span = 0; span < outlines.length - 1; span++) {
      for (let edge = 0; edge < sides; edge++) {
        if (omit?.(span, edge)) continue
        const next = (edge + 1) % sides
        quad(span * sides + edge, span * sides + next, (span + 1) * sides + next, (span + 1) * sides + edge)
      }
    }
  } else {
    for (let edge = 0; edge < sides; edge++) {
      const next = (edge + 1) % sides
      const start = positions.length / 3
      for (const ring of outlines) positions.push(...ring[edge]!, ...ring[next]!)
      for (let span = 0; span < outlines.length - 1; span++) {
        if (omit?.(span, edge)) continue
        const vertex = start + 2 * span
        quad(vertex, vertex + 1, vertex + 3, vertex + 2)
      }
    }
  }
  if (!openStart) {
    const start = positions.length / 3
    for (const vertex of first) positions.push(...vertex)
    for (let i = 1; i < sides - 1; i++) triangle(start, start + i + 1, start + i)
  }
  if (!openEnd) {
    const start = positions.length / 3
    for (const vertex of last) positions.push(...vertex)
    for (let i = 1; i < sides - 1; i++) triangle(start, start + i, start + i + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function clippedOutline(x: number, y: number, z: number, width: number, length: number, corner: number): Point3[] {
  const left = x - width / 2
  const right = x + width / 2
  const bow = z - length / 2
  const stern = z + length / 2
  return [
    [left + corner, y, bow],
    [right - corner, y, bow],
    [right, y, bow + corner],
    [right, y, stern - corner],
    [right - corner, y, stern],
    [left + corner, y, stern],
    [left, y, stern - corner],
    [left, y, bow + corner],
  ]
}

export function bevelBox([x, y, z]: Point3, [width, height, length]: Point3, bevel: number) {
  const cut = Math.min(bevel, Math.min(width, height, length) * 0.24)
  const bottom = y - height / 2
  const top = y + height / 2
  return loft([clippedOutline(x, bottom, z, width - cut * 2, length - cut * 2, cut), clippedOutline(x, bottom + cut, z, width, length, cut * 2), clippedOutline(x, top - cut, z, width, length, cut * 2), clippedOutline(x, top, z, width - cut * 2, length - cut * 2, cut)])
}

export function strut(start: Point3, end: Point3, baseRadius: number, tipRadius = baseRadius, sides = 7) {
  const a = new Vector3(...start)
  const b = new Vector3(...end)
  const direction = b.clone().sub(a)
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize())
  const center = a.lerp(b, 0.5)
  return new CylinderGeometry(tipRadius, baseRadius, direction.length(), sides).applyQuaternion(rotation).translate(center.x, center.y, center.z)
}

/** The opening models' finishes project in local meters. Supply a common UV attribute for merging. */
export function joinOpeningParts(parts: readonly BufferGeometry[]) {
  for (const geometry of parts) {
    if (!geometry.hasAttribute('uv')) geometry.setAttribute('uv', new BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2))
  }
  const result = mergeGeometries([...parts])
  if (!result) throw new Error('Opening model parts must use compatible indexed geometry')
  result.computeBoundingBox()
  result.computeBoundingSphere()
  for (const geometry of parts) geometry.dispose()
  return result
}

export function quadSurface(a: Point3, b: Point3, c: Point3, d: Point3) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...d], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.computeVertexNormals()
  return geometry
}
