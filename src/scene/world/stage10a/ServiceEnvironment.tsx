import { useEffect, useMemo } from 'react'
import { BoxGeometry, Color, CylinderGeometry, Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'

import type { Stage2Materials } from '../stage2/stage2Materials'
import type { XZPoint } from '../worldData'

import { TerrainRoad } from '../stage2/Stage2Meshes'
import { creekSection, CREEK_CROSSING_Z } from './coastalCreek'
import { CreekWater } from './CreekWater'
import { createHabitatBatches } from './groundCover'
import { crossingParts, harborServiceParts, HARBOR_ACCESS, JUNCTION_ACCESS, roadsideParts, type SitePart } from './serviceSites'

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

function siteFixtures(materials: Stage2Materials) {
  const box = new BoxGeometry(1, 1, 1),
    round = new CylinderGeometry(0.5, 0.5, 1, 10)
  const meshes: InstancedMesh[] = []
  for (const [site, parts] of [
    ['apron', harborServiceParts()],
    ['gauge', crossingParts()],
    ['junction', roadsideParts('junction')],
    ['wash', roadsideParts('wash')],
  ] as const) {
    const groups = new Map<string, SitePart[]>()
    for (const p of parts) {
      const key = p.finish + (p.round ? '-drum' : '')
      const group = groups.get(key)
      if (group) group.push(p)
      else groups.set(key, [p])
    }
    for (const [name, instances] of groups) {
      const first = instances[0]!,
        mesh = new InstancedMesh(first.round ? round : box, materials[first.finish], instances.length)
      mesh.name = '10a-' + site + '-' + name
      mesh.castShadow = ['warehouseRoof', 'warehouseWall', 'concrete', 'weatheredConcrete', 'steel'].includes(first.finish)
      mesh.receiveShadow = true
      instances.forEach((p, i) => {
        const rotation = new Quaternion().setFromEuler(new Euler(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0))
        mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(...p.position), rotation, new Vector3(...p.size)))
        mesh.setColorAt(i, new Color(p.color ?? '#ffffff'))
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
      box.dispose()
      round.dispose()
    },
  }
}

export function ServiceEnvironment({ materials }: { materials: Stage2Materials }) {
  const fixtures = useMemo(() => siteFixtures(materials), [materials])
  const cover = useMemo(() => createHabitatBatches(), [])
  useEffect(() => () => fixtures.dispose(), [fixtures])
  useEffect(() => () => cover.dispose(), [cover])
  return (
    <group name="ash-harbor-land-and-drainage">
      <CreekWater />
      <TerrainRoad material={materials.gravel} name="harbor-apron-access" points={HARBOR_ACCESS} widthM={6.2} spacingM={14} yOffset={0.12} />
      <TerrainRoad material={materials.gravel} name="rescue-verge-access" points={JUNCTION_ACCESS} widthM={5.6} spacingM={8} yOffset={-0.13} />
      {inspectionTracks.map((points, i) => (
        <TerrainRoad key={i} material={materials.gravel} name={'creek-gauge-track-' + i} points={points} widthM={3.6} spacingM={7} yOffset={-0.145} />
      ))}
      {[...fixtures.meshes, ...cover.meshes].map((m) => (
        <primitive key={m.name} object={m} dispose={null} />
      ))}
    </group>
  )
}
