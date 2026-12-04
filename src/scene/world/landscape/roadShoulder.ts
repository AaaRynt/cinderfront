import { BufferGeometry, Color, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import { addShaderCode, extendMaterialShader } from '@/scene/materials/shaderExtensions'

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
  return extendMaterialShader(material, asphalt ? 'sealed-road-wear' : 'graded-shoulder', (shader) => {
    shader.uniforms.uRoadSoil = { value: new Color('#8f7958') }
    shader.vertexShader = addShaderCode(shader.vertexShader, 'common', 'attribute float roadShoulder; varying float vRoadShoulder;')
    shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', 'vRoadShoulder=roadShoulder;')
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', 'uniform vec3 uRoadSoil; varying float vRoadShoulder;')
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      `
      float shoulder=vRoadShoulder;
      ${
        asphalt
          ? `
        if(groundXZ.x>3100. && groundXZ.x<5050. && groundXZ.y<510. && groundXZ.y> -360.) {
          float centerZ=groundXZ.x<4050.?-300.+(groundXZ.x-3100.)*.4210526:100.+(groundXZ.x-4050.)*.35;
          float verge=abs(groundXZ.y-centerZ)*.939;
          if(verge<5.65) shoulder=verge/5.5;
        }
        float wheelWear=(1.-smoothstep(.065,.20,abs(shoulder-.38)))*(.66+broad*.34);
        vec2 repairs=groundXZ*vec2(.062,.099);
        vec2 panel=floor(repairs);
        float replacement=step(.82,landscapeHash(panel+vec2(74.,22.)));
        vec2 localRepair=abs(fract(repairs)-vec2(.49,.51));
        float roadPatch = replacement*(1.-smoothstep(.37,.45,max(localRepair.x,localRepair.y)+(pockets-.5)*.08));
        float shrinkage = abs(landscapeNoise(groundXZ*.37)-.51);
        float hairline = (1.-smoothstep(.008,.015+footprint*.009,shrinkage))*(1.-smoothstep(.13,.52,footprint))*smoothstep(.58,.84,pockets);
        diffuseColor.rgb *= (1.-wheelWear*.14)*(1.-roadPatch*.27)*(1.-hairline*.23);
        diffuseColor.rgb += vec3(.019,.017,.012)*wheelWear;
      `
          : ''
      }
      float dust = smoothstep(.71,1.0,shoulder+(pockets-.5)*.14);
      vec3 shoulderSoil=uRoadSoil*(.68+pockets*.37+mineral*.18);
      diffuseColor.rgb=mix(diffuseColor.rgb,shoulderSoil,dust*${asphalt ? '.67' : '.82'});
    `,
    )
    if (asphalt) shader.fragmentShader = addShaderCode(shader.fragmentShader, 'roughnessmap_fragment', 'roughnessFactor=mix(roughnessFactor,.64,.44*wheelWear+.28*roadPatch);')
  })
}
