import { BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshStandardMaterial, Raycaster, SRGBColorSpace, Vector3 } from 'three'

import type { XZPoint } from '../worldData'
import type { EntrySign, EntrySignLabel, ThresholdMark } from './entries'

import { addShaderCode, extendMaterialShader } from '../../materials/shaderExtensions'
import { createDeterministicRandom } from '../stage2/environment/seededLayout'
import { createTerrainRoadGeometry } from '../stage2/terrainGeometry'
import { sampleTerrainPolyline } from '../stage2/terrainModel'
import { preparedTerrainRoad } from '../stage2/terrainPresentation'
import { TERRAIN_ROAD_SPECS } from '../stage2/terrainPresentationSpecs'
import { HARBOR_ACCESS } from '../stage10a/serviceSites'
import { stepFrom } from './boundaryLayout'

const SIGN_INK = {
  fuel: ['FUEL STORAGE', '#455b59', '#efe2bd'],
  ammunition: ['AMMUNITION ACCESS', '#515840', '#f1e4bd'],
  radar: ['RADAR HILL', '#52655c', '#e1e6c8'],
  rail: ['LOADING SIDING', '#3f5354', '#e4dbbc'],
  rack: ['PRODUCT PIPE RACK', '#526566', '#e8e3ca'],
  buried: ['FIREWATER RETURN', '#685c42', '#f2d9aa'],
  feeder: ['POWER FEEDER', '#746044', '#fae4b8'],
  courtyard: ['SERVICE COURTYARD', '#42605a', '#e9e6d0'],
} as const

const labelKeys = Object.keys(SIGN_INK) as EntrySignLabel[]

export function createEntrySignMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const context = canvas.getContext('2d')!
  const random = createDeterministicRandom('ash-harbor-porcelain-entry-plates')
  for (const [i, key] of labelKeys.entries()) {
    const y = i * 32
    const [name, enamel, marking] = SIGN_INK[key]
    context.fillStyle = enamel
    context.fillRect(0, y, 512, 32)
    context.strokeStyle = marking
    context.lineWidth = 1.7
    context.strokeRect(6, y + 3.5, 500, 25)
    context.fillStyle = marking
    context.font = 'bold 22px Arial'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(name, 256, y + 17, 453)
    for (let j = 0; j < 54; j++) {
      context.fillStyle = j % 3 ? '#65533d' : '#e2d5b1'
      context.globalAlpha = 0.3
      context.fillRect(8 + 496 * random(), y + 3 + 24 * random(), 1 + random() * 3, 1 + random())
    }
    context.globalAlpha = 1
  }
  const atlas = new CanvasTexture(canvas)
  atlas.colorSpace = SRGBColorSpace
  atlas.name = '10d-entry-enamel'
  const material = new MeshStandardMaterial({ map: atlas, roughness: 0.75, metalness: 0.09 })
  return {
    material,
    dispose() {
      atlas.dispose()
      material.dispose()
    },
  }
}

export function entrySignGeometry(signs: readonly EntrySign[]) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (const sign of signs) {
    const [x, y, z] = sign.position
    const [tx, tz] = sign.along
    const [width, height] = sign.size
    const row = labelKeys.indexOf(sign.label)
    for (const face of [-1, 1]) {
      const start = pos.length / 3
      const px = x - tz * face * 0.034,
        pz = z + tx * face * 0.034
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const) {
        const a = (u - 0.5) * width * face
        pos.push(px + a * tx, y + (v - 0.5) * height, pz + a * tz)
        uv.push(0.008 + 0.984 * u, 1 - (row * 32 + (1 - v) * 29 + 1.5) / 256)
      }
      index.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
  }
  const result = new BufferGeometry()
  result.setAttribute('position', new Float32BufferAttribute(pos, 3))
  result.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  result.setIndex(index)
  result.computeVertexNormals()
  result.computeBoundingSphere()
  return result
}

const serviceRoad = { id: 'harbor-apron-access', points: HARBOR_ACCESS, width: 6.2, spacing: 14, offset: 0.12 }

export function createThresholdGeometry(marks: readonly ThresholdMark[]) {
  const targets = new Map<string, Mesh>()
  const owned: BufferGeometry[] = []
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const plain = new MeshBasicMaterial({ side: DoubleSide })
  const xyz: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const tint = new Color()
  function roadTarget(id: string) {
    let mesh = targets.get(id)
    if (mesh) return mesh
    const spec = id === serviceRoad.id ? serviceRoad : TERRAIN_ROAD_SPECS.find((s) => s.id === id)!
    let geometry = preparedTerrainRoad(id, spec.points, spec.width, spec.spacing, spec.offset)
    if (!geometry) {
      const points = sampleTerrainPolyline(spec.points, spec.spacing, spec.offset).map(([x, , z]): XZPoint => [x, z])
      geometry = createTerrainRoadGeometry(points, spec.width, spec.offset + 0.18)
      owned.push(geometry)
    }
    mesh = new Mesh(geometry, plain)
    targets.set(id, mesh)
    return mesh
  }
  try {
    for (const { route, center, axis, size, tint: color } of marks) {
      const mesh = roadTarget(route)
      const right: XZPoint = [axis[1], -axis[0]]
      const columns = Math.ceil(size[0] / 1.4)
      const rows = Math.ceil(size[1] / 1.35)
      const vertices: Array<number | null> = []
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= columns; c++) {
          const p = stepFrom(stepFrom(center, axis, (r / rows - 0.5) * size[1]), right, (c / columns - 0.5) * size[0])
          ray.ray.origin.set(p[0], 500, p[1])
          const hit = ray.intersectObject(mesh, false)[0]
          if (hit) {
            vertices.push(xyz.length / 3)
            xyz.push(p[0], hit.point.y + 0.014, p[1])
            tint.set(color).multiplyScalar(0.88 + 0.12 * Math.sin(p[0] * 2.3 + p[1]))
            colors.push(tint.r, tint.g, tint.b)
          } else vertices.push(null)
          if (c === 0 || r === 0) continue
          const i = vertices.length - 1
          const [a, b, d, e] = [vertices[i - columns - 2], vertices[i - columns - 1], vertices[i - 1], vertices[i]]
          if (a == null || b == null || d == null || e == null) continue
          indices.push(a, d, b, b, d, e)
        }
    }
  } finally {
    owned.forEach((g) => g.dispose())
    plain.dispose()
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function thresholdMaterial() {
  return extendMaterialShader(new MeshStandardMaterial({ vertexColors: true, roughness: 0.91, polygonOffset: true, polygonOffsetFactor: -1 }), 'worn-entry-threshold', (shader) => {
    const varying = 'varying vec2 vEntryGround;'
    shader.vertexShader = addShaderCode(shader.vertexShader, 'common', varying)
    shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', 'vEntryGround = position.xz;')
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', varying)
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      /* glsl */ `
      float scuff = sin(vEntryGround.x * 37.1 + sin(vEntryGround.y * 9.1)) * sin(vEntryGround.y * 73.7 - vEntryGround.x * 32.6);
      scuff *= 1. - smoothstep(.025,.13,length(fwidth(vEntryGround)));
      diffuseColor.rgb *= .89 + .19 * scuff;
      if (scuff > .65) discard;
    `,
    )
  })
}
