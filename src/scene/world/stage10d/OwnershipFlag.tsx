import type { Group } from 'three'

import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CylinderGeometry, MathUtils, MeshStandardMaterial, Quaternion, Vector3 } from 'three'

import { simulationStore } from '@/simulation/store'

import type { WorldPosition } from '../worldData'

import { localMotionTime, type MotionClock } from '../stage8b/motionClock'
import { WIND_DIRECTION } from '../stage8b/wind'
import { createOwnershipCloth, FLAG_SIZE, type FlagSide } from './flagCloth'

const LINE = new CylinderGeometry(0.022, 0.022, 1, 5)
const LINE_METAL = new MeshStandardMaterial({ color: '#615c54', roughness: 0.85 })

export function OwnershipFlag({ side, attachment }: { side: FlagSide; attachment: WorldPosition }) {
  const flow = useRef<Group>(null)
  const clock = useRef<MotionClock>(null)
  const resources = useMemo(() => {
    const phase = { value: localMotionTime(simulationStore.getState().timeSeconds) }
    return { phase, ...createOwnershipCloth(side, phase) }
  }, [side])
  const direction = useRef(new Vector3())
  const inverse = useRef(new Quaternion())
  useLayoutEffect(() => {
    clock.current = resources.phase
  }, [resources])
  useFrame(() => {
    if (clock.current) clock.current.value = localMotionTime(simulationStore.getState().timeSeconds)
    const mounted = flow.current
    if (!mounted?.parent) return
    const wind = direction.current.set(WIND_DIRECTION[0], 0, WIND_DIRECTION[1])
    wind.applyQuaternion(mounted.parent.getWorldQuaternion(inverse.current).invert())
    const yaw = -Math.atan2(wind.z, wind.x)
    // The yardarm halyard keeps ship cloth on the starboard side as the
    // carrier changes bearing. The yard pole can stream freely downwind.
    mounted.rotation.y = side === 'attacker' ? MathUtils.clamp(yaw, -0.7, 0.7) : yaw
  })
  useEffect(() => () => resources.dispose(), [resources])
  const line = FLAG_SIZE[side][1] + 0.26
  return (
    <group name={side + '-flag-attachment'} position={attachment} dispose={null}>
      <mesh name={side + '-flag-halyard'} geometry={LINE} material={LINE_METAL} position={[0, -0.5 * line, 0]} scale={[1, line, 1]} />
      <group ref={flow} name={side + '-flag-wind-bearing'}>
        <mesh name={side + '-ownership-flag'} geometry={resources.geometry} material={resources.visible} customDepthMaterial={resources.depth} castShadow receiveShadow />
      </group>
    </group>
  )
}
