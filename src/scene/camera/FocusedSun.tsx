import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { DirectionalLight, MathUtils, Vector3 } from 'three'

import { DAWN } from '../lighting/dawn'
import { shadowCoverage } from './shadowCoverage'

const SHADOW_MAP_SIZE = 1024
const SUN_DISTANCE = 9800
const sunOffset = DAWN.sun.clone().multiplyScalar(SUN_DISTANCE)
const lightRight = new Vector3(0, 1, 0).cross(DAWN.sun).normalize()
const lightUp = DAWN.sun.clone().cross(lightRight)

/** The sole focused shadow map follows the observer in the sun's image plane. */
export function FocusedSun() {
  const light = useRef<DirectionalLight>(null)
  const center = useRef(new Vector3())
  useFrame(({ camera, controls }) => {
    const sun = light.current
    if (!sun) return
    const orbit = controls as unknown as { target?: Vector3 } | null
    const focus = orbit?.target ?? center.current.set(0, 0, 0)
    const distance = camera.position.distanceTo(focus)
    const closeSpan = Math.max(68, distance * 0.65)
    const span = MathUtils.lerp(closeSpan, shadowCoverage(distance), MathUtils.smoothstep(distance, 174, 275))
    const texel = (span * 2) / SHADOW_MAP_SIZE
    const right = focus.dot(lightRight)
    const up = focus.dot(lightUp)
    center.current
      .copy(focus)
      .addScaledVector(lightRight, Math.round(right / texel) * texel - right)
      .addScaledVector(lightUp, Math.round(up / texel) * texel - up)
    sun.target.position.copy(center.current)
    sun.target.updateMatrixWorld()
    sun.position.copy(center.current).add(sunOffset)
    const c = sun.shadow.camera
    if (c.left !== -span) {
      const depth = 280 + 1.9 * span
      c.left = -span
      c.right = span
      c.top = span
      c.bottom = -span
      c.near = SUN_DISTANCE - depth
      c.far = SUN_DISTANCE + depth
      c.updateProjectionMatrix()
      sun.shadow.bias = -0.045 / (2 * depth)
      sun.shadow.normalBias = MathUtils.lerp(0.028, 0.18, MathUtils.smoothstep(span, 68, 850))
    }
  }, -1)
  return (
    <directionalLight name="dawn-focused-sun" ref={light} castShadow color={DAWN.sunlight} intensity={DAWN.sunIntensity} position={sunOffset} shadow-mapSize-height={SHADOW_MAP_SIZE} shadow-mapSize-width={SHADOW_MAP_SIZE}>
      <orthographicCamera attach="shadow-camera" args={[-2200, 2200, 2200, -2200, 50, 22000]} />
    </directionalLight>
  )
}
