import type { MeshStandardMaterial } from 'three'

import { addShaderCode, extendMaterialShader } from '@/scene/materials/shaderExtensions'

import { applyLandscapeSurface } from '../landscape/landscapeMaterial'
import { getTerrainHeight } from '../stage2/terrainModel'
import { SERVICE_BUILDINGS } from '../stage10b/serviceBuildings'
import { APRON_DRAINS, SERVICE_WALKS } from '../stage10b/serviceLayout'

function downhill(x: number, z: number) {
  const dx = getTerrainHeight(x - 2, z) - getTerrainHeight(x + 2, z)
  const dz = getTerrainHeight(x, z - 2) - getTerrainHeight(x, z + 2)
  const length = Math.hypot(dx, dz) || 1
  return [dx / length, dz / length] as const
}

const glVec = (x: number, z: number) => `vec2(${x.toFixed(5)},${z.toFixed(5)})`
const filmSources = Object.values(APRON_DRAINS).map(([x, z], i) => `pavingFilm(groundXZ-${glVec(x, z)},${glVec(...downhill(x, z))},${i === 2 ? '2.5' : '4.7'},pockets)`)
const walks = SERVICE_WALKS.flatMap((walk) => walk.slice(1).map((to, i) => `pavingDistance(groundXZ,${glVec(walk[i]![0], walk[i]![1])},${glVec(to[0], to[1])})`))
const nearestWalk = walks.reduce((a, b) => `min(${a},${b})`)
const foundations = SERVICE_BUILDINGS.map(({ x, z, w, d }) => `pavingFooting(groundXZ - ${glVec(x, z)},${glVec(w / 2, d / 2)})`)
const nearestFooting = foundations.reduce((a, b) => `min(${a},${b})`)

export function pavingFinish<T extends MeshStandardMaterial>(material: T, apron = false): T {
  applyLandscapeSurface(material, 0.24)
  return extendMaterialShader(material, apron ? 'service-paving' : 'installation-paving', (shader) => {
    if (apron)
      shader.fragmentShader = addShaderCode(
        shader.fragmentShader,
        'common',
        `
      float pavingDistance(vec2 p,vec2 a,vec2 b) {
        vec2 ab=b-a; return length(p-a-clamp(dot(p-a,ab)/dot(ab,ab),0.,1.)*ab);
      }
      float pavingFooting(vec2 p, vec2 size) {
        vec2 edge = abs(p) - size;
        return length(max(edge,0.)) + min(max(edge.x,edge.y),0.);
      }
      float pavingFilm(vec2 p,vec2 fall,float lengthM,float pore) {
        float along=dot(p,fall), edge=dot(p,vec2(-fall.y,fall.x));
        return (1.-smoothstep(.14,1.,length(vec2((along-lengthM*.30)/lengthM,edge/(1.15+.29*sin(along*1.7))))))*(.73+.27*pore);
      }
    `,
      )
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      `
      // Nominal 5.6 m pours, offset at each row, with individually replaced slabs.
      vec2 laid = groundXZ + vec2(-1.8,1.4);
      float row = floor(laid.y/5.6);
      float rowOffset = landscapeHash(vec2(row,7.))*4.7;
      float pitch = 5.4+1.25*landscapeHash(vec2(row,13.));
      float column = floor((laid.x+rowOffset)/pitch);
      vec2 inSlab = vec2(mod(laid.x+rowOffset,pitch),mod(laid.y,5.6));
      vec2 edgeToJoint = min(inSlab,vec2(pitch,5.6)-inSlab);
      float jointDistance = min(edgeToJoint.x,edgeToJoint.y);
      float wearChip = smoothstep(.62,.89,pockets)*.065;
      float pour = landscapeHash(vec2(column,row)+19.);
      float joint = (1.-smoothstep(.012+wearChip,.031+wearChip+footprint*.5,jointDistance))*(1.-smoothstep(.10,.45,footprint));
      joint *= mix(.39,1.,smoothstep(.14,.85,pour+macro*.22));
      float oldPanel = 1.-smoothstep(.74,.9,pour);
      float localPatch = smoothstep(.61,.92,macro)*smoothstep(.44,.64,broad)*(.65+.35*oldPanel);
      diffuseColor.rgb *= (.94+pour*.12+macro*.17)*(1.-joint*.28)*(1.-.23*localPatch);
      diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,1.023,.86),oldPanel*.48);
      ${
        apron
          ? `
        float foundation = ${nearestFooting};
        float contact = 1. - smoothstep(.05,.71+pockets*.17,foundation);
        diffuseColor.rgb *= 1. - .29 * contact * smoothstep(-.46,-.05,foundation);
        float walking = 1.-smoothstep(.94,1.44,${nearestWalk}+(pockets-.5)*.08);
        diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.20,1.15,1.05),walking*.83);
        float oil = max(${filmSources[0]},${filmSources[1]});
        float mineralDeposit = ${filmSources[2]};
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.041,.039,.028),.82*oil);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.23,.219,.178),.55*mineralDeposit);
      `
          : ''
      }
    `,
    )
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'roughnessmap_fragment',
      `
      roughnessFactor = mix(roughnessFactor,.97,joint*.35);
      ${apron ? 'roughnessFactor=mix(roughnessFactor,.48,oil*.70);' : ''}
    `,
    )
  })
}
