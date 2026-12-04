import { useEffect, useMemo } from 'react'
import { BoxGeometry, Color, CylinderGeometry, Euler, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import type { Stage2Materials } from '../stage2/stage2Materials'
import type { MotionClock } from '../stage8b/motionClock'
import type { ServiceLabel } from '../stage10b/serviceBuildings'
import type { XZPoint } from '../worldData'

import { TerrainRoad } from '../stage2/Stage2Meshes'
import { serviceSignUv } from '../stage8a/signAtlas'
import { barrierGeometry, chippedThresholdGeometry, drumGeometry, gableGeometry, usedTireGeometry } from '../stage10b/propShapes'
import { creekSection, CREEK_CROSSING_Z } from './coastalCreek'
import { CreekWater } from './CreekWater'
import { createHabitatBatches } from './groundCover'
import { crossingParts, harborServiceLayout, HARBOR_ACCESS, JUNCTION_ACCESS, roadsideLabel, roadsideParts, type SitePart } from './serviceSites'

const crossing = creekSection(CREEK_CROSSING_Z)
const inspectionTracks: readonly (readonly XZPoint[])[] = [
  [
    [crossing.x - 44, crossing.z + 9],
    [crossing.x - 26, crossing.z + 2],
    [crossing.x - 12, crossing.z],
  ],
  [
    [crossing.x + 12, crossing.z],
    [crossing.x + 25, crossing.z],
    [crossing.x + 38, crossing.z + 5],
  ],
]

function signFaces(labels: readonly ServiceLabel[]) {
  const faces = labels.map(({ id, x, y, z, width, height }) => {
    const plane = new PlaneGeometry(width, height)
    const [left, bottom, right, top] = serviceSignUv(id)
    const uv = plane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, left + uv.getX(i) * (right - left), bottom + uv.getY(i) * (top - bottom))
    return plane.rotateY(Math.PI).translate(x, y, z)
  })
  const geometry = mergeGeometries(faces)!
  for (const face of faces) face.dispose()
  return geometry
}

function siteFixtures(materials: Stage2Materials, signTexture: Texture) {
  const shapes = {
    box: new BoxGeometry(1, 1, 1),
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 12),
    gable: gableGeometry(),
    barrier: barrierGeometry(),
    drum: drumGeometry(),
    tire: usedTireGeometry(),
    threshold: chippedThresholdGeometry(),
  }
  const apron = harborServiceLayout()
  const matrices = { position: new Vector3(), scale: new Vector3(), matrix: new Matrix4(), rotation: new Quaternion(), angles: new Euler(), color: new Color() }
  const meshes: InstancedMesh[] = []
  for (const [site, parts] of [
    ['apron', apron.parts],
    ['gauge', crossingParts()],
    ['junction', roadsideParts('junction')],
    ['wash', roadsideParts('wash')],
  ] as const) {
    const groups = new Map<string, SitePart[]>()
    for (const part of parts) {
      const key = part.finish + (part.shape ? '-' + part.shape : '')
      const group = groups.get(key)
      if (group) group.push(part)
      else groups.set(key, [part])
    }
    for (const [name, instances] of groups) {
      const first = instances[0]!
      const mesh = new InstancedMesh(shapes[first.shape ?? 'box'], materials[first.finish], instances.length)
      mesh.name = '10a-' + site + '-' + name
      mesh.castShadow = ['warehouseRoof', 'warehouseWall', 'concrete', 'weatheredConcrete', 'steel'].includes(first.finish) && first.shape !== 'cylinder'
      mesh.receiveShadow = true
      instances.forEach((part, i) => {
        const { position, scale, matrix, rotation, angles, color } = matrices
        rotation.setFromEuler(angles.set(part.pitch ?? 0, part.yaw ?? 0, part.roll ?? 0))
        mesh.setMatrixAt(i, matrix.compose(position.fromArray(part.position), rotation, scale.fromArray(part.size)))
        mesh.setColorAt(i, color.set(part.color ?? '#ffffff'))
      })
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      meshes.push(mesh)
    }
  }
  const signs = [
    { id: 'apron', geometry: signFaces(apron.labels) },
    { id: 'junction', geometry: signFaces([roadsideLabel('junction')]) },
    { id: 'wash', geometry: signFaces([roadsideLabel('wash')]) },
  ]
  const enamel = new MeshStandardMaterial({ map: signTexture, roughness: 0.74, metalness: 0.09 })
  return {
    meshes,
    signs,
    enamel,
    dispose() {
      meshes.forEach((mesh) => mesh.dispose())
      Object.values(shapes).forEach((geometry) => geometry.dispose())
      signs.forEach(({ geometry }) => geometry.dispose())
      enamel.dispose()
    },
  }
}

export function ServiceEnvironment({ materials, clock, signTexture }: { materials: Stage2Materials; clock: MotionClock; signTexture: Texture }) {
  const fixtures = useMemo(() => siteFixtures(materials, signTexture), [materials, signTexture])
  const cover = useMemo(() => createHabitatBatches(clock), [clock])
  useEffect(() => () => fixtures.dispose(), [fixtures])
  useEffect(() => () => cover.dispose(), [cover])
  return (
    <group name="ash-harbor-land-and-drainage" dispose={null}>
      <CreekWater />
      <TerrainRoad material={materials.gravel} name="harbor-apron-access" points={HARBOR_ACCESS} widthM={6.2} spacingM={14} yOffset={0.12} />
      <TerrainRoad material={materials.gravel} name="rescue-verge-access" points={JUNCTION_ACCESS} widthM={5.6} spacingM={8} yOffset={-0.13} />
      {inspectionTracks.map((points, i) => (
        <TerrainRoad key={i} material={materials.gravel} name={'creek-gauge-track-' + i} points={points} widthM={3.6} spacingM={7} yOffset={-0.145} />
      ))}
      {fixtures.signs.map(({ id, geometry }) => (
        <mesh key={id} name={'10b-sign-' + id} geometry={geometry} material={fixtures.enamel} receiveShadow />
      ))}
      {[...fixtures.meshes, ...cover.meshes].map((mesh) => (
        <primitive key={mesh.name} object={mesh} />
      ))}
    </group>
  )
}
