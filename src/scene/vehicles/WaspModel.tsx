import type { ThreeElements } from '@react-three/fiber'

import { MeshBasicMaterial } from 'three'

import { SurfaceMaterial } from '@/scene/materials/SurfaceMaterial'

import { clamp01, createPrismGeometryXZ } from './modelGeometry'
import { WASP_GEOMETRY } from './waspGeometry'

export interface WaspModelProps extends Omit<ThreeElements['group'], 'children'> {
  /** Visual wake intensity. The hull itself remains in raw meters. */
  wakeStrength?: number
}

const WAKE_GEOMETRY = createPrismGeometryXZ(
  [
    [-14, 124],
    [-42, 232],
    [42, 232],
    [14, 124],
  ],
  0.05,
  0.08,
)

const MATERIALS = {
  hull: new SurfaceMaterial('marine', { color: '#929da2', roughness: 0.72, metalness: 0.28 }, { meters: [23.2, 10.2], waterline: 0.28, strength: 0.58 }),
  recess: new SurfaceMaterial('marine', { color: '#263238', roughness: 0.78, metalness: 0.18 }),
  deck: new SurfaceMaterial('traction', { color: '#343c40', roughness: 0.9, metalness: 0.08 }, { meters: [12, 14.4] }),
  island: new SurfaceMaterial('paint', { color: '#9ca7ac', roughness: 0.76, metalness: 0.24 }, { meters: [15.5, 8.4], strength: 0.44 }),
  hardware: new SurfaceMaterial('metal', { color: '#606e73', roughness: 0.68, metalness: 0.44 }, { meters: [4.4, 3.9], strength: 0.64 }),
  windows: new SurfaceMaterial('glass', { color: '#101b22', roughness: 0.2, metalness: 0.65 }, { strength: 0.64 }),
  marking: new MeshBasicMaterial({ color: '#d8d8cf' }),
}

const STATIC_SHIP = (
  <>
    <mesh name="wasp-hull" geometry={WASP_GEOMETRY.hull} material={MATERIALS.hull} castShadow receiveShadow />
    <mesh name="wasp-stern-recess" geometry={WASP_GEOMETRY.sternRecess} material={MATERIALS.recess} />
    <mesh name="wasp-flight-deck" geometry={WASP_GEOMETRY.deck} material={MATERIALS.deck} receiveShadow />
    <mesh name="wasp-elevator-decks" geometry={WASP_GEOMETRY.elevatorDecks} material={MATERIALS.deck} receiveShadow />
    <mesh name="wasp-elevator-hardware" geometry={WASP_GEOMETRY.elevatorRims} material={MATERIALS.hardware} />
    <mesh name="wasp-deck-edge-fittings" geometry={WASP_GEOMETRY.edges} material={MATERIALS.hardware} />
    <mesh name="wasp-island" geometry={WASP_GEOMETRY.island} material={MATERIALS.island} castShadow />
    <mesh name="wasp-island-hardware" geometry={WASP_GEOMETRY.islandHardware} material={MATERIALS.hardware} castShadow />
    <mesh name="wasp-bridge-windows" geometry={WASP_GEOMETRY.bridgeWindows} material={MATERIALS.windows} />
    <mesh name="wasp-deck-markings" geometry={WASP_GEOMETRY.deckPaint} material={MATERIALS.marking} />
  </>
)

/** Meter-scale hull. The waterline is local Y=0, bow points -Z, and starboard is +X. */
export function WaspModel({ wakeStrength = 0.3, ...groupProps }: WaspModelProps) {
  const wake = clamp01(wakeStrength)
  return (
    <group {...groupProps} dispose={null}>
      {STATIC_SHIP}
      <mesh name="wasp-wake" geometry={WAKE_GEOMETRY} visible={wake > 0.01} renderOrder={-1}>
        <meshBasicMaterial color="#dceff3" depthWrite={false} opacity={0.08 + wake * 0.24} transparent />
      </mesh>
    </group>
  )
}
