import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group, type InstancedMesh } from 'three'

import { simulationStore } from '@/simulation/store'

import { applyDawnHaze } from '../../lighting/dawn'
import { createFrontagePebbles } from './frontagePebbles'
import { createLandingTrackGeometry } from './landingTracks'

function trackMaterial(clock: { value: number }) {
  const material = new MeshStandardMaterial({ roughness: 0.79, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uObservationTime = clock
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 trackHistory; varying vec4 vTrackHistory; varying vec2 vTrackUV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrackHistory = trackHistory; vTrackUV = uv;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uObservationTime; varying vec4 vTrackHistory; varying vec2 vTrackUV;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float age = uObservationTime - vTrackHistory.x;
        if (age < 0.) discard;
        float wetTrack = vTrackHistory.y * (1. - .79 * smoothstep(1.,43.,age));
        float width = abs(vTrackUV.x);
        float diagonal = vTrackUV.y * 24. + width * 3.1;
        float resolveTread = 1. - smoothstep(.055,.21,fwidth(vTrackUV.y));
        float tread = mix(.58,.5 + .5 * cos(diagonal),resolveTread);
        float feather = 1. - smoothstep(.59,1.,width + .12 * sin(vTrackUV.y * 8.8) * resolveTread);
        vec3 compacted = mix(vec3(.167,.123,.084),vec3(.113,.089,.060),vTrackHistory.w);
        vec3 pressed = mix(compacted,vec3(.086,.076,.053),wetTrack);
        diffuseColor.rgb = pressed * (.85 + .22 * tread);
        diffuseColor.a = vTrackHistory.z * feather * (.44 + .30 * tread) * smoothstep(0.,.12,age);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.85,.60,wetTrack);')
  }
  material.customProgramCacheKey = () => 'lav-contact-traces'
  return applyDawnHaze(material)
}

export function LandingFrontage() {
  const traces = useRef<Group>(null)
  const traceClock = useRef<{ value: number }>(null)
  const resources = useMemo(() => {
    const clock = { value: simulationStore.getState().timeSeconds }
    const tracks = [createLandingTrackGeometry(0), createLandingTrackGeometry(1)]
    const pebbles = createFrontagePebbles()
    return {
      clock,
      tracks,
      pebbles,
      tracksMaterial: trackMaterial(clock),
      pebbleMaterial: applyDawnHaze(new MeshStandardMaterial({ roughness: 0.94, vertexColors: true, flatShading: true })),
    }
  }, [])
  useLayoutEffect(() => {
    traceClock.current = resources.clock
  }, [resources.clock])
  useFrame(() => {
    const time = simulationStore.getState().timeSeconds
    if (traceClock.current) traceClock.current.value = time
    if (traces.current)
      traces.current.children.forEach((mesh, i) => {
        mesh.visible = time >= resources.tracks[i]!.firstAt
      })
  })
  useEffect(
    () => () => {
      resources.tracks.forEach(({ geometry }) => geometry.dispose())
      resources.tracksMaterial.dispose()
      resources.pebbleMaterial.dispose()
      resources.pebbles.shape.dispose()
    },
    [resources],
  )
  const pebbles = resources.pebbles
  const pebblesRef = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const instance = pebblesRef.current
    if (!instance) return
    pebbles.matrices.forEach((matrix, i) => {
      instance.setMatrixAt(i, matrix)
      instance.setColorAt(i, pebbles.colors[i]!)
    })
    instance.instanceMatrix.needsUpdate = true
    if (instance.instanceColor) instance.instanceColor.needsUpdate = true
    instance.computeBoundingSphere()
    return () => instance.dispose()
  }, [pebbles])

  return (
    <group name="stage10c-landing-frontage" dispose={null}>
      {pebbles.matrices.length > 0 && <instancedMesh ref={pebblesRef} name="landing-margin-pebbles" args={[pebbles.shape, resources.pebbleMaterial, pebbles.matrices.length]} receiveShadow />}
      <group ref={traces} name="landing-contact-traces">
        {resources.tracks.map(({ geometry, firstAt }, i) => (
          <mesh key={i} name={i === 0 ? 'lav-west-tire-traces' : 'lav-east-tire-traces'} geometry={geometry} material={resources.tracksMaterial} visible={resources.clock.value >= firstAt} renderOrder={1} receiveShadow />
        ))}
      </group>
    </group>
  )
}
