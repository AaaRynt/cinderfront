import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

import { createDeterministicRandom } from '../stage2/environment/seededLayout'

type Point = readonly [number, number, number]
/** Small opaque, vertex-colored meshes. No textures, alpha cards or leaf objects. */
class MeshWriter {
  positions: number[] = []
  colors: number[] = []
  triangle(a: Point, b: Point, c: Point, tint: string, shade = 1) {
    this.positions.push(...a, ...b, ...c)
    const color = new Color(tint).multiplyScalar(shade)
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b)
  }
  branch(a: Point, b: Point, radius: number, tip: number, tint: string, sides = 3) {
    const start = new Vector3(...a),
      end = new Vector3(...b),
      direction = end.clone().sub(start).normalize()
    const u = new Vector3(0, 0, 1).cross(direction).normalize()
    if (u.lengthSq() < 0.01) u.set(1, 0, 0)
    const v = direction.clone().cross(u).normalize()
    const ring = (center: Vector3, r: number, i: number): Point =>
      center
        .clone()
        .addScaledVector(u, Math.cos((i * Math.PI * 2) / sides) * r)
        .addScaledVector(v, Math.sin((i * Math.PI * 2) / sides) * r)
        .toArray()
    for (let i = 0; i < sides; i++) {
      const p = ring(start, radius, i),
        q = ring(start, radius, i + 1),
        r = ring(end, tip, i),
        s = ring(end, tip, i + 1)
      this.triangle(p, q, r, tint, 0.85 + i * 0.05)
      this.triangle(q, s, r, tint, 0.85 + i * 0.05)
    }
  }
  leaf(center: Point, angle: number, length: number, width: number, tint: string, rise = 0.04, drop = 0.03) {
    const [x, y, z] = center,
      dx = (Math.cos(angle) * length) / 2,
      dz = (Math.sin(angle) * length) / 2,
      nx = (-Math.sin(angle) * width) / 2,
      nz = (Math.cos(angle) * width) / 2
    const a: Point = [x - dx, y, z - dz],
      b: Point = [x + nx, y + rise, z + nz],
      c: Point = [x + dx, y + drop, z + dz],
      d: Point = [x - nx, y + rise, z - nz]
    this.triangle(a, b, c, tint)
    this.triangle(a, c, d, tint, 0.88)
  }
  geometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    return geometry
  }
}
function fitWidth(geometry: BufferGeometry, radius = 0.49) {
  geometry.computeBoundingBox()
  const b = geometry.boundingBox!,
    e = Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z))
  geometry.scale(radius / e, 1, radius / e)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
function blade(mesh: MeshWriter, root: Point, yaw: number, h: number, sweep: number, width: number, dry: boolean) {
  const [x, y, z] = root
  const dx = Math.cos(yaw),
    dz = Math.sin(yaw)
  const a: Point = [x - dz * width, y, z + dx * width]
  const b: Point = [x + dz * width, y, z - dx * width]
  const c: Point = [x + dx * sweep * 0.37 - dz * width * 0.45, h * 0.58, z + dz * sweep * 0.37 + dx * width * 0.45]
  const d: Point = [x + dx * sweep * 0.37 + dz * width * 0.45, h * 0.56, z + dz * sweep * 0.37 - dx * width * 0.45]
  const tip: Point = [x + dx * sweep, h, z + dz * sweep]
  mesh.triangle(a, b, c, dry ? '#928463' : '#68734b')
  mesh.triangle(b, d, c, dry ? '#b4a07b' : '#849051')
  mesh.triangle(c, d, tip, dry ? '#c7b488' : '#b0bc79')
  return tip
}

export function createGrassGeometry(variant = 0, origin: 'root' | 'center' = 'root') {
  const random = createDeterministicRandom(`6a:grass:${variant}`)
  const mesh = new MeshWriter()
  for (let i = 0; i < (variant >= 2 ? 14 : 10); i++) {
    const a = i * 2.399 + random() * 0.9
    const r = Math.sqrt(random()) * 0.24
    blade(mesh, [Math.cos(a) * r, -0.055, Math.sin(a) * r], a + random() * 0.65, 0.29 + random() * 0.67, 0.18 + random() * 0.26, 0.013 + random() * 0.023, i % 4 !== 0)
  }
  const geometry = fitWidth(mesh.geometry())
  if (origin === 'center') geometry.translate(0, -0.5, 0)
  return geometry
}

export function createScrubGeometry(variant = 0, origin: 'root' | 'center' = 'root') {
  const random = createDeterministicRandom(`6a:scrub:${variant}`)
  const mesh = new MeshWriter()
  const dense = variant >= 2
  for (let i = 0; i < 5; i++) {
    const a = i * 2.399 + variant * 0.8
    const reach = 0.25 + random() * 0.21
    const h = 0.36 + random() * 0.43
    const root: Point = [Math.cos(a) * 0.09, -0.06, Math.sin(a) * 0.09]
    const fork: Point = [Math.cos(a) * reach * 0.55, h * 0.48, Math.sin(a) * reach * 0.55]
    const end: Point = [Math.cos(a) * reach, h, Math.sin(a) * reach]
    mesh.branch(root, end, 0.026, 0.003, '#8c785a')
    for (let j = 0; j < (dense ? 4 : 3); j++) {
      const angle = a + j * 2.04
      const u = (dense ? 0.46 : 0.63) + j * 0.116
      const center: Point = [fork[0] + (end[0] - fork[0]) * u + 0.067 * Math.cos(angle), h * (0.48 + u * 0.52), fork[2] + (end[2] - fork[2]) * u + 0.067 * Math.sin(angle)]
      mesh.leaf(center, angle, 0.2 + random() * 0.15, 0.09 + random() * 0.085, j % 2 ? '#a7ab75' : '#778457', 0.055, 0.07 * (random() - 0.3))
    }
  }
  const geometry = fitWidth(mesh.geometry())
  if (origin === 'center') geometry.translate(0, -0.5, 0)
  return geometry
}

export function createReedGeometry() {
  const mesh = new MeshWriter()
  const random = createDeterministicRandom('west-bluff-rushes')
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399
    const r = Math.sqrt(random()) * 0.29
    const root: Point = [Math.cos(a) * r, -0.055, Math.sin(a) * r]
    const h = 0.54 + random() * 0.69
    blade(mesh, root, a, h * 0.79, 0.24 + random() * 0.17, 0.023 + random() * 0.021, false)
    if (i % 3 === 0) {
      const [x, y, z] = root
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const low: Point = [x + dx * 0.08, h - 0.13, z + dz * 0.08]
      const high: Point = [low[0] + dx * 0.017, h + 0.044, low[2] + dz * 0.017]
      const stalkTip: Point = [low[0], h, low[2]]
      mesh.triangle([x - dz * 0.013, y, z + dx * 0.013], [x + dz * 0.013, y, z - dx * 0.013], stalkTip, '#878651')
      for (const phi of [a, a + Math.PI * 0.5]) {
        const u = Math.cos(phi) * 0.033,
          v = Math.sin(phi) * 0.033
        const left: Point = [low[0] - u, h - 0.047, low[2] - v]
        const right: Point = [low[0] + u, h - 0.036, low[2] + v]
        mesh.triangle(low, left, right, '#72653d')
        mesh.triangle(left, high, right, '#8b744b')
      }
    }
  }
  return fitWidth(mesh.geometry())
}

/** Three overlapping angular strata, closed embedded bases, chipped shoulders.
 * Every vertex stays inside the historical half-width/half-depth square. */
export function createRockGeometry(variant = 0) {
  const random = createDeterministicRandom(`6a:fracture:${variant}`),
    mesh = new MeshWriter()
  for (let slab = 0; slab < 3; slab++) {
    const radius = slab === 0 ? 0.43 : variant === 1 && slab === 2 ? 0.12 : 0.19 + random() * 0.06,
      x = (slab - 1) * 0.18,
      z = (random() - 0.5) * 0.35,
      h = slab === 0 ? (variant === 0 ? 0.72 : 0.52) : variant === 1 && slab === 2 ? 0.15 : 0.19 + random() * 0.3,
      n = variant === 0 ? 5 : 6
    const bottom: Point[] = [],
      shoulder: Point[] = [],
      fracture: Point[] = [],
      top: Point[] = []
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + 0.2,
        r = radius * (0.86 + random() * 0.14)
      bottom.push([x + Math.cos(a) * r, -0.1, z + Math.sin(a) * r * 0.76])
      shoulder.push([x + Math.cos(a) * r * 0.97, h * (0.1 + random() * 0.06), z + Math.sin(a) * r * 0.74])
      fracture.push([x + Math.cos(a) * r * (0.82 + random() * 0.12) + 0.025, h * (0.42 + random() * 0.13), z + Math.sin(a) * r * 0.65])
      top.push([x + Math.cos(a) * r * (variant === 0 ? 0.61 : 0.74) + 0.035, h * (0.81 + random() * 0.19), z + Math.sin(a) * r * 0.53])
    }
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n,
        tint = j % 2 ? '#c4beb0' : '#a9a28f'
      mesh.triangle(bottom[j]!, bottom[k]!, shoulder[j]!, tint, 0.75)
      mesh.triangle(bottom[k]!, shoulder[k]!, shoulder[j]!, tint, 0.82)
      mesh.triangle(shoulder[j]!, shoulder[k]!, fracture[j]!, tint, 0.9)
      mesh.triangle(shoulder[k]!, fracture[k]!, fracture[j]!, '#c8c0aa', 0.9)
      mesh.triangle(fracture[j]!, fracture[k]!, top[j]!, tint)
      mesh.triangle(fracture[k]!, top[k]!, top[j]!, tint, 0.94)
      if (j > 0 && j < n - 1) {
        mesh.triangle(top[0]!, top[j]!, top[k]!, '#d2c9b7', 0.94 + random() * 0.06)
        mesh.triangle(bottom[0]!, bottom[k]!, bottom[j]!, '#a9a28f', 0.8)
      }
    }
  }
  for (let i = 0; i < mesh.positions.length; i += 9)
    for (let axis = 0; axis < 3; axis++) {
      const k = i + 3 + axis,
        l = i + 6 + axis
      ;[mesh.positions[k], mesh.positions[l]] = [mesh.positions[l]!, mesh.positions[k]!]
      ;[mesh.colors[k], mesh.colors[l]] = [mesh.colors[l]!, mesh.colors[k]!]
    }
  return fitWidth(mesh.geometry())
}

export type TreeForm = 'upright' | 'wind'

// The four accepted dryland placement envelopes in local model units.
// The finer branches and their ambient flex fit inside these reservations.
export const DRYLAND_TREE_ENVELOPES = {
  upright: [
    { radius: 0.5149169592050971, height: 1.126315951347351, span: 0.9135096371173859 },
    { radius: 0.5002319430063935, height: 1.067487120628357, span: 0.8969495296478271 },
  ],
  wind: [
    { radius: 0.6888346030410373, height: 1.0850865840911865, span: 0.9149882793426514 },
    { radius: 0.6044853751741706, height: 1.0694067478179932, span: 0.76242795586586 },
  ],
} as const

export function createTreeGeometry(form: TreeForm | 'riparian', variant: number) {
  const random = createDeterministicRandom(`ash-harbor:tree:${form}:${variant}`)
  const wood = new MeshWriter()
  const foliage = new MeshWriter()
  const wet = form === 'riparian'
  const lean = wet ? 0.1 : form === 'wind' ? 0.195 : 0.039
  const trunkPoint = (y: number): Point => [lean * y * y + 0.019 * Math.sin(y * 5), y, 0.03 * y]
  const rings = [-0.085, 0.23, 0.51, 0.75, 0.96]
  const radii = [0.058, 0.039, 0.026, 0.014, 0.0035]
  for (let i = 1; i < rings.length; i++) wood.branch(trunkPoint(rings[i - 1]!), trunkPoint(rings[i]! + 0.008), radii[i - 1]!, radii[i]!, '#83715b', 5)
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4 + 0.4
    wood.branch(trunkPoint(0.089), [Math.cos(a) * 0.13, -0.086, Math.sin(a) * 0.13], 0.034, 0.007, '#746654', 4)
  }
  for (let i = 0; i < (wet ? 8 : 7); i++) {
    const a = i * 2.399 + variant * 0.72 + 0.24 * random()
    const y = 0.35 + (i + random() * 0.45) * (wet ? 0.071 : 0.067)
    const from = trunkPoint(y)
    const reach = (wet ? 0.33 : 0.27) * (1 - (0.36 * i) / 7) * (0.78 + random() * 0.44)
    const rise = (wet ? 0.17 : 0.14) + random() * 0.13
    const knee: Point = [from[0] + Math.cos(a) * reach * 0.57, y + rise * 0.68, from[2] + Math.sin(a) * reach * 0.57]
    const split: Point = [from[0] + Math.cos(a) * reach, y + rise, from[2] + Math.sin(a) * reach]
    wood.branch(from, knee, 0.023 - i * 0.0017, 0.012, '#85735e', 4)
    wood.branch(knee, split, 0.014, 0.006, '#97856a', 4)
    for (let j = 0; j < 3; j++) {
      const direction = a + (j - 1) * 1.2 + 0.38 * (random() - 0.5)
      const extension = (wet ? 0.135 : 0.11) + random() * 0.082
      const tip: Point = [split[0] + Math.cos(direction) * extension, split[1] + (wet ? 0.105 : 0.068) + 0.09 * random(), split[2] + Math.sin(direction) * extension]
      wood.branch(split, tip, 0.008, 0.0016, '#9a886a')
      for (let k = 0; k < (wet ? 7 : 6); k++) {
        const u = 0.18 + k / (wet ? 7 : 6)
        const angle = direction + (k % 2 ? 1 : -1) * (0.72 + random() * 0.85)
        const spread = 0.029 + 0.046 * random()
        const along: Point = [split[0] + (tip[0] - split[0]) * u + Math.cos(angle) * spread, split[1] + (tip[1] - split[1]) * u, split[2] + (tip[2] - split[2]) * u + Math.sin(angle) * spread]
        const colors = wet ? ['#64804d', '#809255', '#9dac70'] : ['#687346', '#838e5a', '#a5a579']
        // Larger interior leaves give each fork a legible mass at a
        // distance. Shorter, tilted leaves break up its outer silhouette.
        const inner = k < 3
        foliage.leaf(along, angle, (wet ? 0.153 : 0.165) + random() * 0.084 + (inner ? 0.053 : 0), (wet ? 0.073 : 0.108) + 0.049 * random() + (inner ? 0.035 : 0), colors[(k + j + i) % 3]!, 0.028 + 0.034 * random(), wet ? -0.064 + random() * 0.105 : -0.018 + random() * 0.078)
      }
    }
  }
  const stem = wood.geometry()
  const leaves = foliage.geometry()
  const envelope = wet ? { radius: 0.57, height: 1.23 } : DRYLAND_TREE_ENVELOPES[form][variant % 2]!
  const radialMaximum = Math.max(
    ...[stem, leaves].map((geometry) => {
      const p = geometry.getAttribute('position')
      let radius = 0
      for (let i = 0; i < p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)))
      return radius
    }),
  )
  const width = (envelope.radius * (wet ? 1 : 0.91)) / radialMaximum
  const height = envelope.height / Math.max(stem.boundingBox!.max.y, leaves.boundingBox!.max.y)
  for (const geometry of [stem, leaves]) {
    geometry.scale(width, height, width)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  }
  return { wood: stem, leaves }
}
