import type { MeshStandardMaterial } from 'three'

/** World-meter breakup on the existing surfaces. Color/roughness only: no
 * displacement, extra terrain sheet, opacity stamp, time or support change. */
export function applyLandscapeSurface(material: MeshStandardMaterial, strength = 0.18, mainland = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLandscapeStrength = { value: strength }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLandscapeWorld; varying float vGroundSlope;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLandscapeWorld=(modelMatrix*vec4(position,1.0)).xyz; vGroundSlope=length(normal.xz)/max(.18,abs(normal.y));')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec3 vLandscapeWorld; varying float vGroundSlope;
      uniform float uLandscapeStrength;
      float landscapeHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float landscapeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(landscapeHash(i),landscapeHash(i+vec2(1,0)),f.x),mix(landscapeHash(i+vec2(0,1)),landscapeHash(i+vec2(1,1)),f.x),f.y);}
    `,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 groundXZ=vLandscapeWorld.xz;
      float broad=landscapeNoise(groundXZ*.027);
      float pockets=landscapeNoise(groundXZ*.19+vec2(13.2,7.9));
      // Fade sub-meter grit before it aliases in wide spectator views.
      float footprint=max(length(dFdx(groundXZ)),length(dFdy(groundXZ)));
      float grit=mix(landscapeNoise(groundXZ*3.1),.5,smoothstep(.14,.9,footprint));
      float mineral=broad*.52+pockets*.34+grit*.14;
      ${
        mainland
          ? `
      float exposed=smoothstep(.043,.245,vGroundSlope)*smoothstep(48.,115.,vLandscapeWorld.y);
      float beds=.5+.5*sin(dot(groundXZ,vec2(.025,.013))+2.4*broad);
      float outcrop=landscapeNoise(groundXZ*.0054+vec2(18.,42.));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.91,.96)*(.74+.28*beds+.36*pockets),exposed*(.28+.66*outcrop));
      if(groundXZ.x>3100. && groundXZ.x<5140. && groundXZ.y<545. && groundXZ.y> -360.) {
        float branch=groundXZ.x<4050.?-300.+(groundXZ.x-3100.)*.42105263:100.+(groundXZ.x-4050.)*.35;
        if(groundXZ.x>5050.) branch=450.-(groundXZ.x-5050.)*.04;
        float d=abs(groundXZ.y-branch)*.939;
        float ballast=(1.-smoothstep(6.2,11.+6.*broad,d))*(.84+.13*pockets);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.24,1.20,1.13)*(.83+.38*mineral),ballast);
      }`
          : ''
      }
      diffuseColor.rgb*=1.0+uLandscapeStrength*(mineral-.53)*2.0;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.07,1.04,.94),uLandscapeStrength*pockets);
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+(mineral-.4)*uLandscapeStrength*.3,.72,1.0);
        ${mainland ? 'if(groundXZ.x>2725. && groundXZ.x<2950. && groundXZ.y< -2410. && groundXZ.y> -2984.) roughnessFactor-=.24*(1.-smoothstep(.067,.14,diffuseColor.g));' : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float resolvable=1.-smoothstep(.08,.65,footprint);
        normal=normalize(normal + mat3(viewMatrix)*vec3((grit-.5)*.14,0.,(pockets-.5)*.10)*resolvable);`,
      )
  }
  material.customProgramCacheKey = () => (mainland ? '10a-landform-cover' : '10a-mineral-grit')
  return material
}
