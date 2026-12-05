import type { MeshStandardMaterial } from 'three'

import { addShaderCode, extendMaterialShader } from '../../materials/shaderExtensions'
import { LANDING_COAST_POINTS } from '../landing/landingSiteData'

const coordinate = (value: number) => value.toFixed(5)
const coastSegments = LANDING_COAST_POINTS.slice(1).map(([x, z], i) => {
  const [ax, az] = LANDING_COAST_POINTS[i]!
  return `if (x <= ${coordinate(x)}) return ${coordinate(az)} + (x - ${coordinate(ax)}) * (${coordinate((z - az) / (x - ax))});`
})

/** Layers on the existing metered soil and sand-road shaders. The approach
 * geometry and its terrain and road support are shared with ordinary playback. */
export function applyLandingSand<T extends MeshStandardMaterial>(material: T, road = false): T {
  return extendMaterialShader(material, road ? 'landing-road-finish' : 'landing-foreshore', (shader) => {
    if (road) {
      shader.vertexShader = addShaderCode(shader.vertexShader, 'common', 'attribute float roadShoulder; varying float vLandingShoulder;')
      shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', 'vLandingShoulder = roadShoulder;')
      shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', 'varying float vLandingShoulder;')
    } else
      shader.fragmentShader = addShaderCode(
        shader.fragmentShader,
        'common',
        `
      float frontageCoast(float x) {
        ${coastSegments.join('\n')}
        return ${coordinate(LANDING_COAST_POINTS.at(-1)![1])};
      }
    `,
      )
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      road
        ? `
      // The existing road decal is compacted along the two LAV routes.
      float packing = 0.;
      if (groundXZ.y > -2960. && groundXZ.y < -2070. && ((groundXZ.x > 4090. && groundXZ.x < 4310.) || (groundXZ.x > 5435. && groundXZ.x < 6020.))) {
        float shoulder = smoothstep(.51,.97,vLandingShoulder + (pockets - .5) * .26);
        packing = (.56 + .28 * broad + .15 * pockets) * (1. - .88 * shoulder);
        vec3 verge = vec3(.287,.223,.147) * (.91 + .19 * broad + .13 * macro + .13 * grit);
        diffuseColor.rgb = mix(diffuseColor.rgb,verge,.51 + .43 * shoulder);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.83,.86,.87),packing);
      }
    `
        : `
      float landingMoisture = 0., sandMask = 0.;
      if (groundXZ.x > 4150. && groundXZ.x < 5700. && groundXZ.y > -3150. && groundXZ.y < -2670. && vLandscapeWorld.y < 20.) {
        float shore = groundXZ.y - frontageCoast(groundXZ.x);
        float group = max(
          smoothstep(4150.,4220.,groundXZ.x) * (1. - smoothstep(4380.,4450.,groundXZ.x)),
          smoothstep(5265.,5370.,groundXZ.x) * (1. - smoothstep(5620.,5700.,groundXZ.x)));
        sandMask = group * (1. - smoothstep(9.,20.,vLandscapeWorld.y)) * (1. - smoothstep(75.,132.,shore));
        float drift = landscapeNoise(groundXZ * vec2(.064,.24) + vec2(9.2,17.));
        float grainLine = landscapeNoise(groundXZ * vec2(.15,.86));
        grainLine = mix(grainLine,.5,smoothstep(.22,1.9,footprint));
        float grainRim = smoothstep(.55,.86,drift)*smoothstep(8.,21.,shore)*(1. - smoothstep(38.,74.,shore));
        landingMoisture = (1. - smoothstep(2. + drift*1.9,13. + drift*9.,shore)) * (.72 + .28 * pockets);
        vec3 sand = mix(vec3(.287,.223,.147),vec3(.177,.148,.103),landingMoisture);
        sand *= .83 + .21 * broad + .15 * macro + .16 * grainLine + .14 * grit;
        sand = mix(sand,sand*vec3(.78,.73,.62),grainRim*.68);
        diffuseColor.rgb = mix(diffuseColor.rgb, sand, sandMask * .79);
      }
    `,
    )
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'roughnessmap_fragment', road ? 'roughnessFactor = mix(roughnessFactor,.78,packing*.6);' : 'roughnessFactor = mix(roughnessFactor,mix(.95,.61,landingMoisture),sandMask*.85);')
  })
}

export function applyCoastSediment<T extends MeshStandardMaterial>(material: T): T {
  return extendMaterialShader(material, 'salt-washed-bank', (shader) => {
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'color_fragment',
      `
      float tidalRock = (1. - smoothstep(.18,1.7,vLandscapeWorld.y)) * (.70+.28*pockets);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.61,.67,.68),tidalRock);
    `,
    )
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'roughnessmap_fragment', 'roughnessFactor = mix(roughnessFactor,.69,tidalRock * .72);')
  })
}
