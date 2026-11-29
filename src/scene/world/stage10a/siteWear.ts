import type { MeshStandardMaterial } from 'three'

import { getTerrainHeight } from '../stage2/terrainModel'

/** The stain starts at the southwest drum rack. Its long axis follows the
 * actual downhill vector on this part of the maintenance apron. */
export function apronWear(material: MeshStandardMaterial) {
  const x = -3086.6,
    z = 4405.2
  const dx = getTerrainHeight(x - 2, z) - getTerrainHeight(x + 2, z),
    dz = getTerrainHeight(x, z - 2) - getTerrainHeight(x, z + 2)
  const length = Math.hypot(dx, dz) || 1
  const compile = material.onBeforeCompile.bind(material),
    cacheKey = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vApronXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvApronXZ=position.xz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vApronXZ;').replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      vec2 delta=vApronXZ-vec2(-3086.6,4405.2), fall=vec2(${(dx / length).toFixed(6)},${(dz / length).toFixed(6)});
      float along=dot(delta,fall), lateral=dot(delta,vec2(-fall.y,fall.x));
      float film=(1.-smoothstep(.22,1.,length(vec2((along-2.8)/4.8,lateral/(1.85+0.28*sin(along*2.))))));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.043,.030),film*.76);
      roughnessFactor=mix(roughnessFactor,.52,film);`,
    )
  }
  material.customProgramCacheKey = () => cacheKey + '-apron-oil'
  return material
}
