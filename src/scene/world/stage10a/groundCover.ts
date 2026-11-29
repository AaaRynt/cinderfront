import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { fitLandscapeBase } from '../landscape/groundFit'
import { createGrassGeometry, createRockGeometry, createScrubGeometry, createTreeGeometry } from '../landscape/landscapeGeometry'
import { isNewLandscapeAllowed } from '../landscape/landscapeReservations'
import { createDeterministicRandom } from '../stage2/environment/seededLayout'
import { creekBankX, creekSection, CREEK_CROSSING_Z } from './coastalCreek'

type CoverKind = 'reed' | 'grass' | 'stone' | 'scrub' | 'tree'
type Habitat = 'creek' | 'verge' | 'hill'
interface Plant {
  kind: CoverKind
  x: number
  z: number
  width: number
  height: number
  yaw: number
  tint: string
}

export function habitatCover(habitat: Habitat) {
  const random = createDeterministicRandom('ash-harbor:habitat:' + habitat)
  const plants: Plant[] = []
  function put(kind: CoverKind, x: number, z: number, w: number, h: number, tint: string) {
    if (!isNewLandscapeAllowed(x, z, w * 0.74 + 0.4)) return
    plants.push({ kind, x, z, width: w, height: h, yaw: random() * 2 * Math.PI, tint })
  }
  if (habitat === 'creek') {
    // Alternate bars and exposed cuts. Brackish gravel at the mouth and
    // the maintained crossing interrupt the upstream reed and willow margin.
    for (let i = 0; i < 272; i++) {
      const z = -2433 - random() * 534
      if (Math.abs(z - CREEK_CROSSING_Z) < 9) continue
      const s = creekSection(z),
        side = random() < 0.5 ? -1 : 1
      const patch = 0.48 * Math.sin(z * 0.062 + side) + 0.35 * Math.sin(z * 0.137) + 0.17 * Math.cos(z * 0.021)
      if (patch < -0.34) continue
      const age = random(),
        bar = side * s.bend > 0.14,
        salt = z < -2922
      const kind: CoverKind = salt || (bar && age < 0.53) ? 'stone' : age < 0.62 ? 'reed' : age < 0.83 ? 'grass' : 'scrub'
      const setback = kind === 'stone' ? 1.12 + random() * 0.7 : kind === 'reed' ? 1.1 + random() * 0.64 : 1.9 + random() * 2
      const w = (kind === 'stone' ? 0.22 : kind === 'reed' ? 0.77 : 1) + random() * (kind === 'stone' ? 1.15 : 1.9)
      put(kind, creekBankX(s, side, setback), z, w, w * (kind === 'stone' ? 0.31 : kind === 'reed' ? 1.18 : 0.68), kind === 'stone' ? '#cfbfac' : kind === 'reed' ? '#a5ae72' : '#c3c790')
    }
    for (const [z, side, age] of [
      [-2453, -1, 5],
      [-2462, -1, 7],
      [-2508, 1, 4],
      [-2515, 1, 7],
      [-2577, -1, 5],
      [-2640, -1, 6.2],
      [-2648, -1, 8.1],
      [-2737, 1, 4.6],
      [-2746, 1, 7.5],
      [-2820, -1, 5.6],
    ] as const) {
      const s = creekSection(z)
      put('tree', creekBankX(s, side, 2.8), z, age, age * 1.18, '#b7cb96')
    }
  } else if (habitat === 'verge') {
    // Open, bladed approach; overgrown outskirts of the old inspection bay;
    // gravel and flood-deposited stone on the outer crossing approach.
    for (const [x0, x1, density] of [
      [4840, 5055, 65],
      [4485, 4710, 41],
      [3910, 4200, 51],
      [3260, 3440, 70],
    ] as const) {
      for (let i = 0; i < density; i++) {
        const x = x0 + (x1 - x0) * random(),
          branchZ = x < 4050 ? -300 + ((x - 3100) * 400) / 950 : 100 + (x - 4050) * 0.35
        const side = random() < 0.72 ? 1 : -1,
          z = branchZ + side * (14 + random() * (x0 < 3500 ? 36 : 22))
        if ((x > 4978 && z > 455) || (Math.abs(x - 3291) < 12 && Math.abs(z + 196) < 10)) continue
        const kind: CoverKind = random() < (x0 < 3500 ? 0.56 : 0.21) ? 'stone' : random() < 0.86 ? 'grass' : 'scrub'
        const w = kind === 'stone' ? 0.4 + 2.1 * random() : 0.68 + random() * 2
        put(kind, x, z, w, w * (kind === 'stone' ? 0.32 : 0.67), kind === 'stone' ? '#c4ae94' : '#d4c599')
      }
    }
  } else {
    // Rock on exposed spur crests, scrub on the shoulders, tree groups in
    // sheltered hollows. Gaps include existing grade, sight and sweep masks.
    for (const [cx, cz, rx, rz] of [
      [3560, 3040, 180, 95],
      [3360, 2780, 140, 85],
      [4680, 3450, 190, 120],
      [4000, 3220, 95, 125],
      [4650, 1590, 160, 140],
    ] as const) {
      for (let i = 0; i < 23; i++) {
        const angle = random() * Math.PI * 2,
          r = Math.sqrt(random()),
          x = cx + Math.cos(angle) * r * rx,
          z = cz + Math.sin(angle) * r * rz
        const sheltered = cx === 4000 || cz === 1590
        const kind: CoverKind = sheltered && i % 7 === 0 ? 'tree' : !sheltered && random() < 0.36 ? 'stone' : random() < 0.64 ? 'scrub' : 'grass'
        const w = kind === 'tree' ? 4 + random() * 4 : kind === 'stone' ? 3 + random() * 7 : 1.4 + random() * 2.6
        put(kind, x, z, w, w * (kind === 'tree' ? 1.26 : kind === 'stone' ? 0.37 : 0.62), sheltered ? '#b6c290' : '#d0bb95')
      }
    }
  }
  return plants
}

// Single cobbles on bars and verges use twenty faces. The larger hill rocks
// keep their fractured, multi-slab profiles and cast shadows.
function gravelGeometry() {
  const geometry = new IcosahedronGeometry(1, 0).scale(0.5, 0.43, 0.4).translate(0, 0.32, 0)
  const normals = geometry.getAttribute('normal'),
    colors: number[] = []
  const tint = new Color('#b3a68c')
  for (let i = 0; i < normals.count; i++) {
    const shade = 0.84 + 0.16 * normals.getY(i)
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function reeds() {
  const r = createDeterministicRandom('bluff-creek-reeds'),
    pos: number[] = [],
    colors: number[] = []
  for (let i = 0; i < 15; i++) {
    const x = (r() - 0.5) * 0.7,
      z = (r() - 0.5) * 0.7,
      h = 0.55 + r() * 0.61,
      w = 0.016 + r() * 0.035,
      lean = (r() - 0.32) * 0.22
    pos.push(x - w, 0, z, x + w, 0, z, x + lean + w, h * 0.67, z + 0.045, x - w, 0, z, x + lean + w, h * 0.67, z + 0.045, x + lean - w, h * 0.67, z + 0.045, x + lean - w, h * 0.67, z + 0.045, x + lean + w, h * 0.67, z + 0.045, x + lean * 1.8, h, z + 0.09)
    for (let j = 0; j < 9; j++) colors.push(...new Color(j < 6 ? '#79824a' : '#bac191').toArray())
    if (i % 3 === 0) {
      pos.push(x + lean - w, h * 0.89, z + 0.085, x + lean + w, h * 0.89, z + 0.085, x + lean, h + 0.12, z + 0.09)
      for (let j = 0; j < 3; j++) colors.push(0.31, 0.23, 0.12)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function createHabitatBatches() {
  const tree = createTreeGeometry('wind', 3)
  const foliage: BufferGeometry[] = []
  const leaves = tree.leaves.getAttribute('position')
  // Low, irregular crown clusters around the branch tips, with open gaps.
  for (let i = 0; i < leaves.count; i += 36) {
    const center = new Vector3()
    for (let j = 0; j < 6; j++) center.add(new Vector3().fromBufferAttribute(leaves, Math.min(i + j, leaves.count - 1)))
    center.multiplyScalar(1 / 6)
    const g = new IcosahedronGeometry(1, 0).scale(0.17 + (i % 5) * 0.013, 0.12, 0.14).translate(center.x, center.y, center.z)
    g.deleteAttribute('uv')
    const t = new Color(i % 72 ? '#889459' : '#687f4e'),
      colors = []
    for (let j = 0; j < g.getAttribute('position').count; j++) colors.push(t.r, t.g, t.b)
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    foliage.push(g)
  }
  const geometries = { tree: mergeGeometries([tree.wood, tree.leaves, ...foliage])!, grass: createGrassGeometry(3), scrub: createScrubGeometry(4), stone: createRockGeometry(3), reed: reeds() }
  tree.wood.dispose()
  tree.leaves.dispose()
  foliage.forEach((g) => g.dispose())
  const gravel = gravelGeometry()
  const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.94 })
  const meshes: InstancedMesh[] = []
  for (const habitat of ['creek', 'verge', 'hill'] as const) {
    const layout = habitatCover(habitat)
    for (const [key, family] of Object.entries(geometries)) {
      const geometry = key === 'stone' && habitat !== 'hill' ? gravel : family
      const plants = layout.filter((p) => p.kind === key)
      if (!plants.length) continue
      const mesh = new InstancedMesh(geometry, material, plants.length)
      mesh.name = '10a-' + habitat + '-' + key
      mesh.castShadow = key === 'tree' || (habitat === 'hill' && key === 'stone')
      mesh.receiveShadow = true
      plants.forEach((p, i) => {
        const m = new Matrix4()
          .makeRotationY(p.yaw)
          .scale(new Vector3(p.width, p.height, p.width * 0.84))
          .setPosition(p.x, 0, p.z)
        mesh.setMatrixAt(i, fitLandscapeBase(geometry, m, key === 'stone' ? 0.065 : 0.024).matrix)
        mesh.setColorAt(i, new Color(p.tint))
      })
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      meshes.push(mesh)
    }
  }
  return {
    meshes,
    dispose() {
      meshes.forEach((m) => m.dispose())
      Object.values(geometries).forEach((g) => g.dispose())
      gravel.dispose()
      material.dispose()
    },
  }
}
