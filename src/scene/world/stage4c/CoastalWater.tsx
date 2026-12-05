import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'

import { simulationStore } from '@/simulation/store'

import { coastalShaderTime } from '../../effects/aftermath/effectClocks'
import { applyDawnHaze } from '../../lighting/dawn'
import { createLandingFoamLayout } from '../landing/landingReservations'
import { applyLandingSurface } from '../landing/landingTerrain'
import { COASTAL_RESPONSE_GLSL, WATER_LIGHT_GLSL } from '../stage10c/dawnWater'
import { QUAY_WATER_GLSL } from '../stage10c/quayWater'
import { createCoastalWaterGeometry, createFoamGeometry, createWetShoreGeometry, FOAM_ALPHA_GLSL, FOAM_SHAPE_GLSL, WETNESS_GLSL } from './coastalWater'
import { createDistantSeaGeometry } from './distantSea'

export function CoastalWater() {
  const timeRef = useRef<{ value: number } | null>(null)
  const resources = useMemo(() => {
    const time = { value: coastalShaderTime(simulationStore.getState().timeSeconds) }
    const water = new MeshStandardMaterial({ roughness: 0.56, metalness: 0.015, side: DoubleSide })
    water.onBeforeCompile = (shader) => {
      shader.uniforms.uCoastalTime = time
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 coastalRegion; attribute float coastalAttenuation; varying vec3 vCoastalRegion; varying vec2 vCoastalXZ; varying float vCoastalAttenuation;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoastalXZ = position.xz; vCoastalRegion = coastalRegion; vCoastalAttenuation = coastalAttenuation;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uCoastalTime;
          varying vec3 vCoastalRegion;
          varying vec2 vCoastalXZ;
          varying float vCoastalAttenuation;
          ${COASTAL_RESPONSE_GLSL}
          ${QUAY_WATER_GLSL}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float waterShelter = vCoastalRegion.x;
          float quay = waterShelter > .03 ? quayContact(vCoastalXZ) : 0.;
          vec2 slope = coastalSlope(vCoastalXZ, uCoastalTime, vCoastalRegion, vCoastalAttenuation);
          float resolveSurface = 1. - smoothstep(9.,62.,length(fwidth(vCoastalXZ)));
          float waveTone = clamp(dot(slope, vec2(-1.35,.87)), -.15, .13) * resolveSurface;
          diffuseColor.rgb = coastalBody(vCoastalRegion) * (1. - .34 * quay + waveTone);
          float waterReflectance = 1. - .48 * quay;`,
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.56,.40,waterShelter) + vCoastalRegion.z * .05 + quay * .03;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          slope *= 1. - .74 * quay;
          normal = normalize(mat3(viewMatrix) * vec3(-slope.x, 1., -slope.y));`,
        )
    }
    water.customProgramCacheKey = () => 'dawn-coastal-water'
    applyDawnHaze(water, WATER_LIGHT_GLSL)
    const foam = new ShaderMaterial({
      uniforms: { uCoastalTime: time },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: 'attribute float foamPhase; varying vec2 vFoamUv; varying float vFoamPhase; void main(){ vFoamUv=uv; vFoamPhase=foamPhase; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float uCoastalTime; varying vec2 vFoamUv; varying float vFoamPhase; void main(){${FOAM_SHAPE_GLSL}\ngl_FragColor=vec4(0.57,0.65,0.61,${FOAM_ALPHA_GLSL});\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    })
    const wet = new MeshStandardMaterial({ color: '#5e6857', roughness: 0.7, opacity: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    wet.onBeforeCompile = (shader) => {
      shader.uniforms.uCoastalTime = time
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float wetEdge; varying float vWetEdge; varying vec2 vCoastalXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWetEdge=wetEdge; vCoastalXZ=position.xz;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uCoastalTime; varying float vWetEdge; varying vec2 vCoastalXZ;')
        .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\ndiffuseColor.a *= (1.0-smoothstep(0.15,1.0,vWetEdge)) * (${WETNESS_GLSL});`)
    }
    wet.customProgramCacheKey = () => 'stage4c-wet-shore-v1'
    applyDawnHaze(wet)
    return { time, water, foam, wet, farGeometry: createDistantSeaGeometry(), oceanGeometry: createCoastalWaterGeometry(), foamGeometry: createFoamGeometry(createLandingFoamLayout()), wetGeometry: applyLandingSurface(createWetShoreGeometry(), 0.018) }
  }, [])
  useLayoutEffect(() => {
    timeRef.current = resources.time
  }, [resources])
  useFrame(() => {
    if (timeRef.current) timeRef.current.value = coastalShaderTime(simulationStore.getState().timeSeconds)
  })
  useEffect(
    () => () => {
      resources.farGeometry.dispose()
      resources.oceanGeometry.dispose()
      resources.foamGeometry.dispose()
      resources.wetGeometry.dispose()
      resources.water.dispose()
      resources.foam.dispose()
      resources.wet.dispose()
    },
    [resources],
  )
  return (
    <group name="stage4c-coastal-water">
      <mesh geometry={resources.farGeometry} material={resources.water} name="6c-distant-sea-visual-only" dispose={null} />
      <mesh geometry={resources.oceanGeometry} material={resources.water} name="4c-continuous-sea" dispose={null} receiveShadow />
      <mesh geometry={resources.foamGeometry} material={resources.foam} name="4c-broken-shore-foam" dispose={null} renderOrder={1} />
      <mesh geometry={resources.wetGeometry} material={resources.wet} name="4c-wet-dry-shore" dispose={null} receiveShadow renderOrder={1} />
    </group>
  )
}
