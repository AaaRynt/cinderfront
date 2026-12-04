import { type BufferGeometry, Color, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Matrix4, MeshDepthMaterial, MeshStandardMaterial, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import type { MotionClock } from '../stage8b/motionClock'

import { fitLandscapeBase } from '../landscape/groundFit'
import { createGrassGeometry, createReedGeometry, createRockGeometry, createScrubGeometry, createTreeGeometry } from '../landscape/landscapeGeometry'
import { isNewLandscapeAllowed } from '../landscape/landscapeReservations'
import { createDeterministicRandom } from '../stage2/environment/seededLayout'
import { applyLocalWind, expandWindBounds, maxWindDisplacement, type PlantWindKind } from '../stage8b/wind'
import { creekBankX, creekSection, CREEK_CROSSING_Z } from './coastalCreek'

type CoverKind = 'reed' | 'grass' | 'stone' | 'scrub' | 'tree'
export type Habitat = 'creek' | 'verge' | 'hill'
export interface Plant {
  kind: CoverKind
  x: number
  z: number
  width: number
  height: number
  yaw: number
  tint: string
}

export function habitatWind(kind: CoverKind, habitat: Habitat): PlantWindKind | undefined {
  if (kind === 'tree') return habitat === 'creek' ? 'riparian' : 'sheltered'
  return kind === 'stone' ? undefined : kind
}

export function habitatCover(habitat: Habitat) {
  const random = createDeterministicRandom('ash-harbor:habitat:' + habitat)
  const plants: Plant[] = []
  function put(kind: CoverKind, x: number, z: number, w: number, h: number, tint: string) {
    const wind = habitatWind(kind, habitat)
    if (!isNewLandscapeAllowed(x, z, w * 0.74 + (wind ? maxWindDisplacement(wind) : 0))) return
    plants.push({ kind, x, z, width: w, height: h, yaw: random() * 2 * Math.PI, tint })
  }
  if (habitat === 'creek') {
    // Alternate bars and exposed cuts. Brackish gravel at the mouth and
    // the maintained crossing interrupt the upstream reed and willow margin.
    for (let i = 0; i < 426; i++) {
      const z = -2433 - random() * 536
      if (Math.abs(z - CREEK_CROSSING_Z) < 11) continue
      const s = creekSection(z),
        side = random() < 0.5 ? -1 : 1
      const patch = 0.48 * Math.sin(z * 0.063 + side) + 0.34 * Math.sin(z * 0.142) + 0.18 * Math.cos(z * 0.021)
      const age = random(),
        bar = side * s.bend > 0.15,
        salt = z < -2912
      if (patch < -0.32 && !bar && !salt) continue
      const kind: CoverKind = salt || (bar && age < 0.74) ? 'stone' : age < 0.66 ? 'reed' : age < 0.83 ? 'grass' : 'scrub'
      const setback = kind === 'stone' ? 1.16 + random() * 0.93 : kind === 'reed' ? 1.15 + random() * 0.78 : 1.8 + random() * 2.15
      const w = (kind === 'stone' ? 0.26 : kind === 'reed' ? 0.82 : 1) + random() * (kind === 'stone' ? 1.29 : 1.79)
      const tint = kind === 'stone' ? '#d3c2a7' : kind === 'reed' ? '#c3cfa0' : age > 0.92 ? '#a5b183' : '#c8c497'
      put(kind, creekBankX(s, side, setback), z, w, w * (kind === 'stone' ? 0.31 : kind === 'reed' ? 0.92 : 0.67), tint)
    }
    // Cohesive small colonies on low banks, leaving the sandier inside bends
    // open and keeping the gravel crossing approaches accessible.
    for (const [z0, side] of [
      [-2478, 1],
      [-2532, -1],
      [-2593, 1],
      [-2619, -1],
      [-2703, 1],
      [-2812, -1],
      [-2865, 1],
    ] as const) {
      for (let i = 0; i < 9; i++) {
        const z = z0 + i * 1.42 + (random() - 0.5) * 1.85
        const s = creekSection(z)
        const width = 0.9 + random() * 0.62
        put(i % 5 ? 'reed' : 'scrub', creekBankX(s, side, 1.38 + random() * 0.56), z, width, 0.87 + random() * 0.76, '#d2d4a3')
      }
    }
    for (const [z, side, age] of [
      [-2453, -1, 5],
      [-2462, -1, 7],
      [-2508, 1, 4],
      [-2515, 1, 7],
      [-2538, -1, 4.9],
      [-2577, -1, 5],
      [-2584, -1, 4.4],
      [-2604, 1, 7.7],
      [-2612, 1, 4.3],
      [-2640, -1, 6.2],
      [-2648, -1, 8.1],
      [-2737, 1, 4.6],
      [-2746, 1, 7.5],
      [-2765, -1, 5.1],
      [-2773, -1, 6.4],
      [-2820, -1, 5.6],
      [-2860, 1, 4.6],
    ] as const) {
      const s = creekSection(z)
      put('tree', creekBankX(s, side, 2.35 + random() * 0.77), z, age, age * 1.06, age > 6.5 ? '#b9c9a0' : '#c7cb9f')
    }
  } else if (habitat === 'verge') {
    // Open, bladed approach; overgrown outskirts of the old inspection bay;
    // gravel and flood-deposited stone on the outer crossing approach.
    for (const [x0, x1, density] of [
      [4840, 5055, 74],
      [4395, 4710, 78],
      [3880, 4240, 82],
      [3260, 3440, 74],
    ] as const) {
      for (let i = 0; i < density; i++) {
        const x = x0 + (x1 - x0) * random(),
          branchZ = x < 4050 ? -300 + ((x - 3100) * 400) / 950 : 100 + (x - 4050) * 0.35
        const side = random() < 0.72 ? 1 : -1,
          z = branchZ + side * (11 + 5 * Math.sin(x * 0.051) ** 2 + random() * (x0 < 3500 ? 34 : 25))
        if ((x > 4978 && z > 455) || (Math.abs(x - 3291) < 12 && Math.abs(z + 196) < 10) || (x < 4475 && x > 4340 && z > 210 && z < 249)) continue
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
      [4000, 3220, 101, 126],
      [4080, 2270, 116, 135],
      [4800, 2140, 138, 105],
      [4650, 1590, 160, 140],
    ] as const) {
      for (let i = 0; i < 27; i++) {
        const angle = random() * Math.PI * 2,
          r = Math.sqrt(random()),
          x = cx + Math.cos(angle) * r * rx,
          z = cz + Math.sin(angle) * r * rz
        const sheltered = cx === 4000 || cz === 1590 || cz === 2270 || cz === 2140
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

function habitatTree(wet: boolean): BufferGeometry {
  const { wood, leaves } = createTreeGeometry(wet ? 'riparian' : 'wind', 1)
  const geometry = mergeGeometries([wood, leaves])!
  wood.dispose()
  leaves.dispose()
  return geometry
}

export function createHabitatBatches(clock: MotionClock) {
  const geometries = { tree: habitatTree(false), grass: createGrassGeometry(3), scrub: createScrubGeometry(4), stone: createRockGeometry(3), reed: createReedGeometry() }
  const creekTree = habitatTree(true)
  const gravel = gravelGeometry()
  const solid = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.94 })
  const materials = new Map<PlantWindKind, MeshStandardMaterial>()
  const depths = new Map<PlantWindKind, MeshDepthMaterial>()
  const meshes: InstancedMesh[] = []
  for (const habitat of ['creek', 'verge', 'hill'] as const) {
    const layout = habitatCover(habitat)
    for (const [kind, family] of Object.entries(geometries) as [CoverKind, BufferGeometry][]) {
      const geometry = kind === 'stone' && habitat !== 'hill' ? gravel : kind === 'tree' && habitat === 'creek' ? creekTree : family
      const plants = layout.filter((plant) => plant.kind === kind)
      if (!plants.length) continue
      const wind = habitatWind(kind, habitat)
      if (wind && !materials.has(wind)) materials.set(wind, applyLocalWind(solid.clone(), wind, clock))
      const mesh = new InstancedMesh(geometry, wind ? materials.get(wind)! : solid, plants.length)
      mesh.name = '10a-' + habitat + '-' + kind
      mesh.castShadow = kind === 'tree' || (habitat === 'hill' && kind === 'stone')
      if (wind && mesh.castShadow) {
        if (!depths.has(wind)) depths.set(wind, applyLocalWind(new MeshDepthMaterial(), wind, clock))
        mesh.customDepthMaterial = depths.get(wind)!
      }
      mesh.receiveShadow = true
      const transform = new Matrix4()
      const scale = new Vector3()
      plants.forEach((p, i) => {
        transform
          .makeRotationY(p.yaw)
          .scale(scale.set(p.width, p.height, p.width * 0.84))
          .setPosition(p.x, 0, p.z)
        mesh.setMatrixAt(i, fitLandscapeBase(geometry, transform, kind === 'stone' ? 0.065 : 0.024).matrix)
        mesh.setColorAt(i, new Color(p.tint))
      })
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      if (wind) expandWindBounds(mesh, wind)
      meshes.push(mesh)
    }
  }
  return {
    meshes,
    dispose() {
      meshes.forEach((mesh) => mesh.dispose())
      Object.values(geometries).forEach((geometry) => geometry.dispose())
      creekTree.dispose()
      gravel.dispose()
      solid.dispose()
      materials.forEach((material) => material.dispose())
      depths.forEach((depth) => depth.dispose())
    },
  }
}
