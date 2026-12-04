import type { MeshStandardMaterial } from 'three'

import { addShaderCode, extendMaterialShader } from '@/scene/materials/shaderExtensions'

import { CREEK_OUTLET, CREEK_STATIONS, creekSection } from '../stage10a/coastalCreek'

const creekMargin = /* glsl */ `
  // The same cubic center and bank widths used by the mainland sections.
  vec4 creekMargin(vec2 p) {
    const vec4 stops[${CREEK_STATIONS.length}] = vec4[](
      ${CREEK_STATIONS.map(([x, z, , width]) => {
        const step = 0.01
        const tangent = (creekSection(z + step).x - creekSection(z - step).x) / (z === CREEK_STATIONS[0][1] || z === CREEK_OUTLET[1] ? step : 2 * step)
        return `vec4(${x.toFixed(1)}, ${z.toFixed(1)}, ${width.toFixed(3)}, ${tangent.toFixed(7)})`
      }).join(',\n      ')}
    );
    for (int i = 0; i < ${CREEK_STATIONS.length - 1}; i++) {
      vec4 a = stops[i], b = stops[i + 1];
      if (p.y < b.y && i < ${CREEK_STATIONS.length - 2}) continue;
      float dz = b.y - a.y;
      float t = clamp((p.y-a.y)/dz,0.,1.);
      float w = t*t*(3.-2.*t);
      float axis = mix(a.x,b.x,w) + dz*t*(1.-t)*((1.-t)*a.w-t*b.w);
      float bend = clamp(((6.-12.*t)*(b.x-a.x)+dz*((6.*t-4.)*a.w+(6.*t-2.)*b.w))/(dz*dz)*34.,-1.,1.);
      float side = sign(p.x-axis);
      float bank = abs(p.x-axis) / (mix(a.z,b.z,w)*(1.+side*bend*.17));
      return vec4(bank, max(0.,side*bend), smoothstep(-2920.,-2820.,p.y), side);
    }
    return vec4(100.,0.,0.,0.);
  }
`

const noise = /* glsl */ `
  float landscapeHash(vec2 p) {
    vec3 hashSeed = fract(vec3(p.xyx) * vec3(.1031,.1013,.0973));
    hashSeed += dot(hashSeed, hashSeed.yzx + 33.33);
    return fract((hashSeed.x + hashSeed.y) * hashSeed.z);
  }
  float landscapeNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(landscapeHash(i),landscapeHash(i+vec2(1,0)),f.x),mix(landscapeHash(i+vec2(0,1)),landscapeHash(i+vec2(1,1)),f.x),f.y);
  }
`

const landformCover = /* glsl */ `
  // Inclined strata use actual surface elevation and broken exposure.
  float slope = length(vLandscapeNormal.xz)/max(.16,abs(vLandscapeNormal.y));
  float exposure = landscapeNoise(groundXZ*.009+vec2(17.,40.));
  float ledge = sin(dot(vLandscapeWorld,vec3(.032,.42,.057)) + broad*4.);
  float fineBeds = mix(.5,.5+.5*ledge,1.-smoothstep(1.1,5.4,footprint));
  float dust = (1.-smoothstep(.10,.38,slope))*smoothstep(.36,.72,exposure);
  float outcrop = smoothstep(.065,.30,slope)*smoothstep(43.,97.,vLandscapeWorld.y)*smoothstep(.19,.70,exposure+.18*fineBeds);
  float hillGrass = smoothstep(.55,.79,exposure+.20*broad)*(1.-smoothstep(.11,.33,slope));
  hillGrass *= smoothstep(28.,71.,vLandscapeWorld.y)*(1.-smoothstep(116.,168.,vLandscapeWorld.y));
  diffuseColor.rgb *= mix(vec3(1.),vec3(1.22,1.16,.98),dust*.62);
  diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.46,.55,.56)*(.75+fineBeds*.40+macro*.41),outcrop*.86);
  diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.69,.83,.51)*(.83+.3*broad),hillGrass*.7);

  if(groundXZ.x>3100. && groundXZ.x<5140. && groundXZ.y<545. && groundXZ.y> -360.) {
    float branch=groundXZ.x<4050.?-300.+(groundXZ.x-3100.)*.42105263:100.+(groundXZ.x-4050.)*.35;
    if(groundXZ.x>5050.) branch=450.-(groundXZ.x-5050.)*.04;
    float d=abs(groundXZ.y-branch)*.939;
    float ballast=(1.-smoothstep(6.3+2.*broad,12.+11.*broad+3.*pockets,d))*(.67+.27*pockets);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.29,1.22,1.16)*(.77+.42*mineral),ballast);
  }

  float dampBank = 0., deposit = 0.;
  if(groundXZ.x>2725. && groundXZ.x<2950. && groundXZ.y< -2416. && groundXZ.y> -2984.) {
    vec4 bank = creekMargin(groundXZ);
    float waveringEdge = (pockets-.5)*.26 + (grit-.5)*.08;
    float reach = 1.-smoothstep(-2433.,-2416.,groundXZ.y);
    dampBank = (1.-smoothstep(1.04,2.35+pockets*.52,bank.x+waveringEdge))*reach;
    float fringe = (1.-smoothstep(2.6,5.25+pockets,bank.x+waveringEdge))*smoothstep(1.13,1.95,bank.x)*bank.z*reach;
    deposit = smoothstep(.21,.81,bank.y+(1.-bank.z)*.76)*smoothstep(.75,1.25,bank.x)*(1.-smoothstep(1.63,2.58,bank.x+waveringEdge))*reach;
    vec3 silt = vec3(.128,.105,.068)*(.77+.5*pockets+.12*grit);
    vec3 gravel = mix(vec3(.27,.215,.139),vec3(.277,.256,.195),1.-bank.z)*(.82+.29*mineral);
    diffuseColor.rgb = mix(diffuseColor.rgb,silt,dampBank*.82);
    diffuseColor.rgb = mix(diffuseColor.rgb,gravel,deposit*.90);
    diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.84,.48)*(.87+.41*macro),fringe*.78);
  }
`

/** Shade continuous ground in world meters. Layer this over the metered atlas
 * when the material needs fine relief as well as large-scale site variation. */
export function applyLandscapeSurface(material: MeshStandardMaterial, strength = 0.18, mainland = false) {
  return extendMaterialShader(material, mainland ? 'landform-cover' : 'mineral-cover', (shader) => {
    shader.uniforms.uLandscapeStrength = { value: strength }
    const varyings = 'varying vec3 vLandscapeWorld; varying vec3 vLandscapeNormal;'
    shader.vertexShader = addShaderCode(shader.vertexShader, 'common', varyings)
    shader.vertexShader = addShaderCode(
      shader.vertexShader,
      'begin_vertex',
      `
      mat4 groundMatrix = modelMatrix;
      #ifdef USE_INSTANCING
        groundMatrix *= instanceMatrix;
      #endif
      vLandscapeWorld = (groundMatrix*vec4(position,1.)).xyz;
      vLandscapeNormal = normalize(transpose(inverse(mat3(groundMatrix)))*normal);
    `,
    )
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', varyings + 'uniform float uLandscapeStrength;\n' + noise + (mainland ? creekMargin : ''))
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      `
      vec2 groundXZ = vLandscapeWorld.xz;
      float footprint = max(length(dFdx(groundXZ)), length(dFdy(groundXZ)));
      float broad = landscapeNoise(groundXZ*.037);
      float macro = landscapeNoise(groundXZ*.012+vec2(41.,19.));
      float pockets = mix(landscapeNoise(groundXZ*.20+vec2(13.,7.9)),.5,smoothstep(1.1,9.,footprint));
      float grit = mix(landscapeNoise(groundXZ*2.9),.5,smoothstep(.10,.57,footprint));
      float mineral = .39*broad+.28*macro+.2*pockets+.13*grit;
      diffuseColor.rgb *= 1.+uLandscapeStrength*(mineral-.51)*1.92;
      ${mainland ? landformCover : ''}
    `,
    )
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'roughnessmap_fragment',
      `
      roughnessFactor=clamp(roughnessFactor+(mineral-.47)*uLandscapeStrength*.28,.68,1.);
      ${mainland ? 'roughnessFactor=mix(roughnessFactor,.77+.12*fineBeds,outcrop*.74); roughnessFactor=mix(roughnessFactor,.65,dampBank*.86*(1.-deposit));' : ''}
    `,
    )
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'normal_fragment_maps',
      `
      float groundResolved = 1.-smoothstep(.1,.68,footprint);
      normal = normalize(normal + mat3(viewMatrix)*vec3((grit-.5)*.18,0.,(pockets-.5)*.14)*groundResolved*uLandscapeStrength);
      ${mainland ? 'normal = normalize(normal + mat3(viewMatrix)*vec3(.08,.015,.14)*ledge*outcrop*(1.-smoothstep(.6,3.1,footprint)));' : ''}
    `,
    )
  })
}
