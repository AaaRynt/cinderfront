import { addShaderCode, extendMaterialShader } from '@/scene/materials/shaderExtensions'
import { SurfaceMaterial } from '@/scene/materials/SurfaceMaterial'

import type { XZPoint } from '../worldData'

import { applyLandscapeSurface } from '../landscape/landscapeMaterial'
import { CORRIDOR_FEATURES, INDUSTRIAL_FEATURES } from '../stage2/stage2Data'

// A signed, metre-scaled cross section of the authored polyline. The draped
// mesh still owns the surface depth, including its clearance at the bridge.
function crossSectionGLSL(points: readonly XZPoint[], axis: 0 | 1) {
  const other = axis === 0 ? 1 : 0,
    v = axis === 0 ? 'x' : 'y',
    across = axis === 0 ? 'y' : 'x'
  const ordered = [...points].sort((a, b) => a[axis] - b[axis])
  let code = 'float bankDistance(vec2 p){\n'
  for (let i = 1; i < ordered.length; i++) {
    const a = ordered[i - 1]!,
      b = ordered[i]!,
      length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const grade = (b[other] - a[other]) / (b[axis] - a[axis])
    code += (i === ordered.length - 1 ? '' : `if(p.${v}<${b[axis].toFixed(1)}) `) + `return (p.${across}-(${a[other].toFixed(1)}+(p.${v}-(${a[axis].toFixed(1)}))*${grade.toFixed(8)}))*${((b[axis] - a[axis]) / length).toFixed(8)};\n`
  }
  return code + '}'
}

export function drainageFinish(wash: boolean) {
  const material = applyLandscapeSurface(new SurfaceMaterial(wash ? 'ballast' : 'slab', { color: wash ? '#8d806a' : '#777b72', roughness: wash ? 0.97 : 0.84 }, { mapping: 'ground', strength: 0.73 }), 0.36)
  return extendMaterialShader(material, wash ? 'dry-scour' : 'concrete-runoff', (shader) => {
    const cross = wash ? crossSectionGLSL(CORRIDOR_FEATURES.dryWash, 1) : crossSectionGLSL(INDUSTRIAL_FEATURES.drainage, 0)
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', cross)
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      `float crossM=bankDistance(groundXZ);` +
        (wash
          ? `
      float thread=crossM+11.*sin(groundXZ.y*.014)+5.*sin(groundXZ.y*.035);
      float scour=1.-smoothstep(3.0,15.,abs(thread)+4.*(pockets-.5));
      float bar=(1.-smoothstep(5.,24.,abs(thread-19.+6.*broad)))*smoothstep(.28,.65,broad);
      diffuseColor.rgb*=1.-.37*scour;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.33,.23)*(.8+.4*grit),bar*.8);

      `
          : `
      float rim=smoothstep(4.5,6.6,abs(crossM));
      float joint=1.-smoothstep(.10,.10+max(.13,fwidth(groundXZ.x)),abs(mod(groundXZ.x+2.,12.)-6.))*(1.-smoothstep(.3,1.8,footprint));
      float outlet=exp(-abs(groundXZ.x-475.)*.032)*exp(-abs(crossM-1.5)*.22);
      diffuseColor.rgb*= (.66+.47*rim)*(1.-.4*joint);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.088,.064), .60*outlet + .22*(1.-smoothstep(1.,3.,abs(crossM)))*pockets);

      `),
    )
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'roughnessmap_fragment', wash ? 'roughnessFactor=mix(roughnessFactor,.98,bar*.70);' : 'roughnessFactor=mix(roughnessFactor,.56,outlet);')
  })
}
