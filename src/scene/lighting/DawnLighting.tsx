import { BackSide } from 'three'

import { FocusedSun } from '../camera/FocusedSun'
import { DAWN, DAWN_SKY_GLSL } from './dawn'

export function DawnLighting() {
  return (
    <>
      <color attach="background" args={['#152a3c']} />
      <fog attach="fog" args={[DAWN.fog, DAWN.fogNear, DAWN.fogFar]} />
      <mesh name="dawn-sky" frustumCulled={false} renderOrder={-100}>
        <sphereGeometry args={[1, 48, 24]} />
        <shaderMaterial
          depthWrite={false}
          fragmentShader={`
            varying vec3 vSkyDirection;
            ${DAWN_SKY_GLSL}
            void main() {
              vec3 ray = normalize(vSkyDirection);
              float sunAngle = length(ray-dawnSun);
              float disc = 1. - smoothstep(.004, .004 + max(.0012,fwidth(sunAngle)), sunAngle);
              gl_FragColor = vec4(dawnSkyColor(ray) + dawnSunColor * (disc * 3.), 1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }
          `}
          side={BackSide}
          vertexShader={`
            varying vec3 vSkyDirection;
            void main() {
              vSkyDirection = position;
              vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
              gl_Position = clip.xyww;
            }
          `}
        />
      </mesh>
      <hemisphereLight color={DAWN.skyFill} groundColor={DAWN.groundBounce} intensity={DAWN.hemisphereIntensity} />
      <ambientLight color={DAWN.ambientFill} intensity={DAWN.ambientIntensity} />
      <FocusedSun />
      <directionalLight color={DAWN.crossFill} intensity={DAWN.crossIntensity} position={[4_000, 6_000, 2_000]} />
    </>
  )
}
