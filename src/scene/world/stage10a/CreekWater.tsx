import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import { simulationStore } from '@/simulation/store'

import { terrainCreekRows } from '../stage2/terrainModel'
import { localMotionTime } from '../stage8b/motionClock'
import { creekBankX, CREEK_HEAD_Z, CREEK_OUTLET } from './coastalCreek'

function createCreekWaterGeometry() {
  const positions: number[] = [],
    coordinates: number[] = [],
    indices: number[] = []
  const sections = terrainCreekRows()
    .map((row) => row.section)
    .filter((s) => s.z >= CREEK_OUTLET[1] - 6 && s.z <= CREEK_HEAD_Z + 6)
    .reverse()
  let distance = 0
  for (const [i, s] of sections.entries()) {
    if (i) distance += Math.hypot(s.x - sections[i - 1]!.x, s.z - sections[i - 1]!.z)
    for (const side of [-1, 0, 1]) {
      positions.push(creekBankX(s, side, 1.16), s.water, s.z)
      coordinates.push(side * 1.16, distance)
    }
    if (i) {
      const a = (i - 1) * 3
      indices.push(a, a + 1, a + 4, a, a + 4, a + 3, a + 1, a + 2, a + 5, a + 1, a + 5, a + 4)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(coordinates, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function CreekWater() {
  const { geometry, material, clock } = useMemo(() => {
    const clock = { value: 0 }
    const material = new MeshStandardMaterial({ color: '#405e59', roughness: 0.47, metalness: 0.08 })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uCreekTime = clock
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vChannel;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvChannel=uv;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uCreekTime; varying vec2 vChannel;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float along=vChannel.y, edge=smoothstep(.36,1.,abs(vChannel.x));
        float resolved=1.-smoothstep(.16,1.6,fwidth(along));
        float ripple=sin(along*2.7 + 3.*vChannel.x + sin(along*.36) - uCreekTime*1.57079633);
        float tidal = smoothstep(445.,609.,along);
        float wind = sin(along*.31 + vChannel.x*4. + uCreekTime*.785398);
        float glint=smoothstep(.48,1.,ripple)*(.55+.44*sin(along*.23+vChannel.x*6.))*mix(1.,.53,tidal);
        diffuseColor.rgb*=1.+resolved*(glint*.18-.036+.025*wind);
        float channelGrain=.5+.5*sin(along*5.1+7.*sin(vChannel.x*19.+along*.8));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.135,.087)*(.82+.30*channelGrain*resolved),edge*.83);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.061,.080),tidal*.77);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        normal=normalize(normal+mat3(viewMatrix)*vec3(.023*ripple+.007*wind,0.,.030*cos(along*2.7-uCreekTime*1.57079633))*resolved);`,
        )
    }
    material.customProgramCacheKey = () => 'west-bluff-creek'
    return { geometry: createCreekWaterGeometry(), material, clock }
  }, [])
  const clockRef = useRef<typeof clock>(null)
  useLayoutEffect(() => {
    clockRef.current = clock
  }, [clock])
  useFrame(() => {
    if (clockRef.current) clockRef.current.value = localMotionTime(simulationStore.getState().timeSeconds)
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
