import type { ThreeElements } from '@react-three/fiber'

import { memo } from 'react'
import * as THREE from 'three'

import { SurfaceMaterial } from '@/scene/materials/SurfaceMaterial'

import { F35_GEOMETRY } from './f35Geometry'
import { clamp01 } from './modelGeometry'

export interface F35BModelProps extends Omit<ThreeElements['group'], 'children'> {
  /** 0 = shut, 1 = fully open. */
  liftFanDoor?: number
  /** 0 = forward-flight nozzle, 1 = fully deflected for vertical lift. */
  nozzleDeflection?: number
  /** 0 = retracted, 1 = fully deployed. */
  gearDeployment?: number
  /** 0..1 visual fan/exhaust power. */
  enginePower?: number
  /** Deterministic lift-fan rotor angle in radians. */
  fanRotationRadians?: number
}

// The tire buffers are the original deck support surfaces.
const WHEEL = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12)
const MAIN_WHEEL = new THREE.CylinderGeometry(0.29, 0.29, 0.14, 12)
const EXHAUST = new THREE.CylinderGeometry(1, 1, 1, 10)

const MATERIALS = {
  airframe: new SurfaceMaterial('airframe', {
    color: '#4b555d',
    roughness: 0.62,
    metalness: 0.42,
    flatShading: true,
  }),
  airframeLight: new SurfaceMaterial('airframe', {
    color: '#59646b',
    roughness: 0.68,
    metalness: 0.34,
    flatShading: true,
  }),
  dark: new SurfaceMaterial('metal', { color: '#11181d', roughness: 0.48, metalness: 0.6 }),
  canopy: new SurfaceMaterial('glass', {
    color: '#19303b',
    roughness: 0.16,
    metalness: 0.58,
  }),
  gear: new SurfaceMaterial('metal', { color: '#9ba3a5', roughness: 0.58, metalness: 0.66 }),
  tire: new SurfaceMaterial('rubber', { color: '#101214', roughness: 0.94, metalness: 0.04 }, { mapping: 'cylinder' }),
  fan: new SurfaceMaterial('metal', { color: '#7b8589', roughness: 0.38, metalness: 0.82 }),
}

interface GearAssemblyProps {
  deployment: number
}

function LandingGear({ deployment }: GearAssemblyProps) {
  const visible = deployment > 0.015
  const fold = 1 - deployment

  return (
    <group name="f35-landing-gear" visible={visible}>
      <group name="f35-nose-gear-pivot" position={[0, -0.6, -4.65]} rotation={[fold * -1.2, 0, 0]}>
        <mesh name="f35-nose-gear-hardware" geometry={F35_GEOMETRY.noseGear} material={MATERIALS.gear} />
        <mesh name="f35-nose-wheel" geometry={WHEEL} material={MATERIALS.tire} position={[0, -1.38, 0]} rotation={[0, 0, Math.PI / 2]} />
        <mesh name="f35-nose-gear-door" geometry={F35_GEOMETRY.noseDoor} material={MATERIALS.airframeLight} position={[0, -0.28, -0.12]} rotation={[0.25, 0, 0]} />
      </group>

      {([-1, 1] as const).map((side) => (
        <group key={side} name={side < 0 ? 'f35-port-gear-pivot' : 'f35-starboard-gear-pivot'} position={[side * 1.18, -0.38, 0.65]} rotation={[0, 0, side * fold * 1.05]}>
          <mesh name="f35-main-gear-hardware" geometry={side < 0 ? F35_GEOMETRY.portGear : F35_GEOMETRY.starboardGear} material={MATERIALS.gear} />
          <mesh name="f35-main-wheel" geometry={MAIN_WHEEL} material={MATERIALS.tire} position={[side * 0.55, -1.36, 0]} rotation={[0, 0, Math.PI / 2]} />
          <mesh name="f35-main-gear-door" geometry={F35_GEOMETRY.mainDoor} material={MATERIALS.airframeLight} position={[side * 0.18, -0.25, 0.04]} rotation={[0, 0, side * -0.2]} />
        </group>
      ))}
    </group>
  )
}

/** A raw-meter F-35B approximation with its bow on local -Z. */
export function F35BModel({ liftFanDoor = 0, nozzleDeflection = 0, gearDeployment = 1, enginePower = 0, fanRotationRadians = 0, ...groupProps }: F35BModelProps) {
  const fanDoor = clamp01(liftFanDoor)
  const nozzle = clamp01(nozzleDeflection)
  const gear = clamp01(gearDeployment)
  const power = clamp01(enginePower)

  return (
    <group {...groupProps} dispose={null}>
      {STATIC_AIRFRAME}

      <group name="f35-lift-fan-rotor" position={[0, 0.99, -0.28]} rotation={[0, fanRotationRadians, 0]}>
        <mesh name="f35-fan-blades" geometry={F35_GEOMETRY.rotor} material={MATERIALS.fan} />
      </group>
      <group name="f35-lift-fan-door-pivot" position={[0, 1.04, 0.62]} rotation={[fanDoor * 1.18, 0, 0]}>
        <mesh name="f35-lift-fan-door" geometry={F35_GEOMETRY.fanDoor} material={MATERIALS.airframeLight} castShadow />
        <mesh name="f35-lift-fan-door-ribs" geometry={F35_GEOMETRY.fanDoorRibs} material={MATERIALS.gear} />
      </group>

      <group name="f35-nozzle-pivot" position={[0, 0.04, 6.6]} rotation={[nozzle * 1.34, 0, 0]}>
        <mesh name="f35-nozzle-petals" geometry={F35_GEOMETRY.nozzleOuter} material={MATERIALS.fan} castShadow />
        <mesh name="f35-nozzle-throat" geometry={F35_GEOMETRY.nozzleInner} material={MATERIALS.dark} />
        <mesh name="f35-engine-glow" geometry={EXHAUST} position={[0, 0, 1.25 + power * 0.55]} rotation={[Math.PI / 2, 0, 0]} scale={[0.25 + power * 0.12, 0.2 + power * 1.6, 0.25 + power * 0.12]} visible={power > 0.02}>
          <meshBasicMaterial color="#91d7ee" opacity={0.18 + power * 0.42} transparent />
        </mesh>
      </group>

      <StableLandingGear deployment={gear} />
    </group>
  )
}

const STATIC_AIRFRAME = (
  <>
    <mesh name="f35-airframe" geometry={F35_GEOMETRY.skin} material={MATERIALS.airframe} castShadow receiveShadow />
    <mesh name="f35-tail-surfaces" geometry={F35_GEOMETRY.controlSurfaces} material={MATERIALS.airframeLight} castShadow />
    <mesh name="f35-canopy" geometry={F35_GEOMETRY.canopy} material={MATERIALS.canopy} castShadow />
    <mesh name="f35-intake-recesses" geometry={F35_GEOMETRY.intakeRecesses} material={MATERIALS.dark} />
    <mesh name="f35-fan-rim" geometry={F35_GEOMETRY.fanRim} material={MATERIALS.airframe} />
    <mesh name="f35-fan-bay" geometry={F35_GEOMETRY.fanBay} material={MATERIALS.dark} />
  </>
)

const StableLandingGear = memo(LandingGear)
