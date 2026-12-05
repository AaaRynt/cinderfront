import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import { simulationStore } from '@/simulation/store'

import { coastalShaderTime } from '../../effects/aftermath/effectClocks'
import { applyDawnHaze } from '../../lighting/dawn'
import { terrainCreekRows } from '../stage2/terrainModel'
import { sampleWaterRegion } from '../stage4c/coastalWater'
import { localMotionTime } from '../stage8b/motionClock'
import { COASTAL_RESPONSE_GLSL, WATER_LIGHT_GLSL } from '../stage10c/dawnWater'
import { creekBankX, CREEK_HEAD_Z, CREEK_OUTLET } from './coastalCreek'

function createCreekWaterGeometry() {
  const positions: number[] = [],
    coordinates: number[] = [],
    flow: number[] = [],
    indices: number[] = []
  const sections = terrainCreekRows()
    .map((row) => row.section)
    .filter((s) => s.z >= CREEK_OUTLET[1] - 6 && s.z <= CREEK_HEAD_Z + 6)
    .reverse()
  let distance = 0
  for (const [i, s] of sections.entries()) {
    if (i) distance += Math.hypot(s.x - sections[i - 1]!.x, s.z - sections[i - 1]!.z)
    const previous = sections[Math.max(0, i - 1)]!
    const next = sections[Math.min(i + 1, sections.length - 1)]!
    const dx = next.x - previous.x,
      dz = next.z - previous.z
    const span = Math.hypot(dx, dz)
    for (const side of [-1, 0, 1]) {
      positions.push(creekBankX(s, side, 1.16), s.water, s.z)
      coordinates.push(side * 1.16, distance)
      flow.push(dx / span, dz / span)
    }
    if (i) {
      const a = (i - 1) * 3
      indices.push(a, a + 1, a + 4, a, a + 4, a + 3, a + 1, a + 2, a + 5, a + 1, a + 5, a + 4)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(coordinates, 2))
  g.setAttribute('flowAxis', new Float32BufferAttribute(flow, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

const mouth = sampleWaterRegion(CREEK_OUTLET[0], CREEK_OUTLET[1])
const tidalRegion = 'vec3(' + [mouth.harbor, mouth.shallow, mouth.wet].map((v) => v.toFixed(6)).join(',') + ')'

export function CreekWater() {
  const { geometry, material, clocks } = useMemo(() => {
    const time = simulationStore.getState().timeSeconds
    const clocks = { local: { value: localMotionTime(time) }, coast: { value: coastalShaderTime(time) } }
    const material = new MeshStandardMaterial({ roughness: 0.48, metalness: 0.015 })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uCreekTime = clocks.local
      shader.uniforms.uCoastalTime = clocks.coast
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flowAxis; varying vec2 vChannel; varying vec2 vFlowAxis; varying vec2 vCreekXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvChannel=uv; vFlowAxis=flowAxis; vCreekXZ=position.xz;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uCreekTime;
          uniform float uCoastalTime;
          varying vec2 vChannel;
          varying vec2 vFlowAxis;
          varying vec2 vCreekXZ;
          ${COASTAL_RESPONSE_GLSL}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float along = vChannel.y;
          float lateral = vChannel.x;
          float edge = smoothstep(.34,1.06,abs(lateral) + .045 * sin(along * .49));
          float tidal = 1. - smoothstep(0.,47.,vCreekXZ.y - (${CREEK_OUTLET[1].toFixed(1)} - (vCreekXZ.x - ${CREEK_OUTLET[0].toFixed(1)}) * .15));
          float resolved = 1. - smoothstep(.17,1.4,length(fwidth(vCreekXZ)));
          float flowPhase = along * 3.3 + sin(along * .27 + lateral * 3.9) * .85 - uCreekTime * 2.35619449;
          float drift = dot(vec2(along, lateral),vec2(.89,9.)) - uCreekTime * .78539816;
          float run = sin(flowPhase) * (.57 + .43 * cos(drift));
          vec3 mainRun = vec3(.055,.124,.127) * (1. + .15 * run * resolved * (1. - edge));
          float bedGrain = .89 + .16 * sin(along * 2.72 + 5. * sin(lateral * 13. + along * .72)) * resolved;
          vec3 silt = vec3(.168,.159,.107) * bedGrain;
          float waterShelter = mix(.56,${mouth.harbor.toFixed(6)},tidal);
          float waterReflectance = 1. - .55 * edge * (1. - tidal);
          diffuseColor.rgb = mix(mix(mainRun,silt,edge * .87),coastalBody(${tidalRegion}),tidal);`,
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.40 + .30 * edge,.56,tidal);')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec2 axis = normalize(vFlowAxis);
          vec2 flowSlope = (axis * .037 * cos(flowPhase) + vec2(-axis.y,axis.x) * .021 * cos(drift)) * resolved * (1. - .67 * edge);
          vec2 tideSlope = coastalSlope(vCreekXZ,uCoastalTime,${tidalRegion},${mouth.attenuation.toFixed(6)});
          vec2 slope = mix(flowSlope,tideSlope,tidal);
          normal = normalize(mat3(viewMatrix) * vec3(-slope.x,1.,-slope.y));`,
        )
    }
    material.customProgramCacheKey = () => 'dawn-west-bluff-creek'
    applyDawnHaze(material, WATER_LIGHT_GLSL)
    return { geometry: createCreekWaterGeometry(), material, clocks }
  }, [])
  const clockRef = useRef<typeof clocks>(null)
  useLayoutEffect(() => {
    clockRef.current = clocks
  }, [clocks])
  useFrame(() => {
    if (!clockRef.current) return
    const time = simulationStore.getState().timeSeconds
    clockRef.current.local.value = localMotionTime(time)
    clockRef.current.coast.value = coastalShaderTime(time)
  })
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  return <mesh name="west-bluff-creek-water" geometry={geometry} material={material} dispose={null} receiveShadow />
}
