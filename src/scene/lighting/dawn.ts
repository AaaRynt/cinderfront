import { Color, MathUtils, Vector3, type MeshStandardMaterial } from 'three'

import { addShaderCode, extendMaterialShader } from '../materials/shaderExtensions'

const azimuth = new Vector3(-6800, 0, -5900).normalize()
const elevation = MathUtils.degToRad(12.4)

export const DAWN = {
  sun: new Vector3(azimuth.x * Math.cos(elevation), Math.sin(elevation), azimuth.z * Math.cos(elevation)),
  sunlight: '#ffd6a7',
  sunIntensity: 2.45,
  skyFill: '#b6cee2',
  groundBounce: '#777062',
  hemisphereIntensity: 1.15,
  ambientFill: '#a2b4c0',
  ambientIntensity: 0.34,
  crossFill: '#9bb5ca',
  crossIntensity: 0.27,
  exposure: 1.1,
  fog: '#5a6e7c',
  fogNear: 1350,
  fogFar: 14_500,
} as const

const glVec = (values: number[]) => 'vec3(' + values.map((value) => value.toFixed(8)).join(',') + ')'

/** Linear radiance shared by the sky, aerial perspective and water reflection. */
export const DAWN_SKY_GLSL = /* glsl */ `
  const vec3 dawnSun = ${glVec(DAWN.sun.toArray())};
  const vec3 dawnSunColor = ${glVec(new Color(DAWN.sunlight).toArray())};

  vec3 dawnSkyColor(vec3 ray) {
    float y = max(0., ray.y);
    float sunward = max(0., dot(normalize(ray.xz + vec2(.00001)), normalize(dawnSun.xz)));
    float horizon = exp(-y * 8.);
    float facing = sunward * sunward;
    facing *= facing;
    vec3 sky = mix(vec3(.115,.163,.208), vec3(.018,.043,.087), smoothstep(0.,.73,y));
    sky += horizon * (vec3(.041,.048,.044) + vec3(.263,.118,.052) * facing);
    float corona = max(0., dot(ray, dawnSun));
    return sky + dawnSunColor * (.16 * pow(corona, 16.) + .31 * pow(corona, 155.));
  }
`

export const DAWN_AERIAL_GLSL =
  DAWN_SKY_GLSL +
  /* glsl */ `
  vec3 dawnAerial(vec3 color, vec3 viewPosition) {
    float distanceM = length(viewPosition);
    if (distanceM <= 85.) return color;
    vec3 ray = transpose(mat3(viewMatrix)) * (viewPosition / distanceM);
    float height = cameraPosition.y + ray.y * distanceM;
    float heightMix = .65 * max(0.,height) + .35 * max(0.,cameraPosition.y);
    float lowAir = exp(-heightMix / 385.);
    float pathLength = (distanceM - 85.) * (.00010 + .00019 * lowAir);
    float atmosphere = max(1. - exp(-pathLength), smoothstep(6200., 19800., distanceM));
    return mix(color, dawnSkyColor(ray), atmosphere);
  }
`

/** Opaque land, water and soft particles converge to the directional sky in
 * linear light. Smaller effects can continue using the scene's stock fog. */
export function applyDawnHaze<T extends MeshStandardMaterial>(material: T, surfaceLight = ''): T {
  material.fog = false
  return extendMaterialShader(material, 'dawn-aerial-perspective', (shader) => {
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', DAWN_AERIAL_GLSL)
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'opaque_fragment', surfaceLight + 'gl_FragColor.rgb = dawnAerial(gl_FragColor.rgb, -vViewPosition);')
  })
}
