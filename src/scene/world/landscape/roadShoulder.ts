import { BufferGeometry, Color, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import type { XZPoint } from '../worldData'

import { distanceToPolyline } from '../stage2/terrainModel'

/** Add only a render attribute; all support positions, normals and indices keep
 * their bytes. A narrow dusty shoulder blends color inside the existing road. */
export function addRoadShoulder(geometry: BufferGeometry, points: readonly XZPoint[], width: number) {
  const p = geometry.getAttribute('position'),
    edge = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) edge[i] = Math.min(1, distanceToPolyline(p.getX(i), p.getZ(i), points) / (width * 0.5))
  geometry.setAttribute('roadShoulder', new Float32BufferAttribute(edge, 1))
  return geometry
}
export function applyRoadShoulder(material: MeshStandardMaterial, asphalt = false) {
  const compile = material.onBeforeCompile.bind(material),
    key = material.customProgramCacheKey.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    shader.uniforms.uRoadSoil = { value: new Color('#786e57') }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float roadShoulder; varying float vRoadShoulder;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoadShoulder=roadShoulder;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRoadSoil; varying float vRoadShoulder;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,uRoadSoil,.64*smoothstep(.72,1.0,vRoadShoulder));')
    if (asphalt)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
      float shoulder=vRoadShoulder;
      if(groundXZ.x>3100. && groundXZ.x<5050. && groundXZ.y<510. && groundXZ.y> -360.) {
        float centerZ=groundXZ.x<4050.?-300.+(groundXZ.x-3100.)*.4210526:100.+(groundXZ.x-4050.)*.35;
        float verge=abs(groundXZ.y-centerZ)*.939;
        if(verge<5.65) shoulder=verge/5.5;
      }
      float traffic=1.-smoothstep(.07,.28,abs(shoulder-.37));
      float repair=(1.-smoothstep(.74,1.,max(abs(groundXZ.x-5039.)/8.,abs(groundXZ.y-446.)/5.)+.1*pockets));
      diffuseColor.rgb*=1.-traffic*.135-repair*.32;
      diffuseColor.rgb=mix(diffuseColor.rgb,uRoadSoil*(.78+.4*pockets),.42*smoothstep(.72,1.,shoulder));
      roughnessFactor=mix(.91,.74,traffic*.77+repair*.23);`,
      )
  }
  material.customProgramCacheKey = () => key() + (asphalt ? '-6c-dusty-edge-10a-asphalt' : '-6c-dusty-edge')
  return material
}
