import { MathUtils, MeshDepthMaterial, Vector3, type InstancedMesh, type MeshStandardMaterial } from 'three'

import { addShaderCode, extendMaterialShader } from '@/scene/materials/shaderExtensions'

import { FLUTTER_PERIOD_SECONDS, GUST_PERIOD_SECONDS, localMotionTime, type MotionClock } from './motionClock'

export const WIND_DIRECTION = [0.8, 0.6] as const
const GUST_SPATIAL_RATE = 0.073
const TAU = Math.PI * 2

export const WIND_PROFILES = {
  grass: { anchor: 0.085, tip: 0.93, bend: 0.62 },
  scrub: { anchor: 0.16, tip: 0.72, bend: 0.44 },
  upright: { anchor: 0.24, tip: 1.04, bend: 1.38 },
  wind: { anchor: 0.24, tip: 1.02, bend: 1.38 },
} as const

export type WindKind = keyof typeof WIND_PROFILES
export function isWindKind(kind: string): kind is WindKind {
  return Object.hasOwn(WIND_PROFILES, kind)
}

const PLANT_WIND = {
  ...WIND_PROFILES,
  reed: { anchor: 0.1, tip: 1.22, bend: 0.53 },
  riparian: { anchor: 0.28, tip: 1.23, bend: 0.84 },
  sheltered: { anchor: 0.29, tip: 1.11, bend: 0.54 },
  dryland: { anchor: 0.26, tip: 1.08, bend: 0.28 },
} as const

export type PlantWindKind = keyof typeof PLANT_WIND

export function windTipWeight(kind: PlantWindKind, localY: number) {
  const { anchor, tip } = PLANT_WIND[kind]
  return MathUtils.clamp((localY - anchor) / (tip - anchor), 0, 1) ** 2
}

export function windBendAt(kind: PlantWindKind, runtime: number, x: number, z: number, localY: number) {
  const time = localMotionTime(runtime)
  const station = x * WIND_DIRECTION[0] + z * WIND_DIRECTION[1]
  const pulse = 0.5 + 0.5 * Math.sin((TAU * time) / GUST_PERIOD_SECONDS - GUST_SPATIAL_RATE * station)
  const flutter = 0.9 + 0.1 * Math.sin((TAU * time) / FLUTTER_PERIOD_SECONDS + station * 0.93 + localY * 4.2)
  return PLANT_WIND[kind].bend * windTipWeight(kind, localY) * (0.16 + 0.84 * pulse ** 2) * flutter
}

export const WIND_GLSL = `
  uniform float uLocalMotionTime;
  const vec2 localWindDirection = vec2(${WIND_DIRECTION.join(', ')});
  const float localWindTau = 6.28318530718;
  float localWindPhase(vec2 origin) {
    return localWindTau * uLocalMotionTime / ${GUST_PERIOD_SECONDS.toFixed(1)} - ${GUST_SPATIAL_RATE} * dot(origin, localWindDirection);
  }
  float localWindGust(vec2 origin) {
    float pulse = 0.5 + 0.5 * sin(localWindPhase(origin));
    return 0.16 + 0.84 * pulse * pulse;
  }
`

// A world-horizontal offset after yaw, scale and ground shear. The visible
// pass also applies the inverse-transpose of this bend to the object normal.
const BEND_GLSL = `
  mat4 windWorld = modelMatrix;
  #ifdef USE_INSTANCING
    windWorld *= instanceMatrix;
  #endif
  vec2 windOrigin = windWorld[3].xz;
  float windStation = dot(windOrigin, localWindDirection);
  float invSpan = 1.0 / (uWindProfile.y - uWindProfile.x);
  float rawWeight = (position.y - uWindProfile.x) * invSpan;
  float weight = clamp(rawWeight, 0.0, 1.0);
  float flutterPhase = localWindTau * uLocalMotionTime / ${FLUTTER_PERIOD_SECONDS.toFixed(1)} + windStation * 0.93 + position.y * 4.2;
  vec2 windForce = localWindDirection * (uWindProfile.z * localWindGust(windOrigin));
  vec2 drift = windForce * (0.9 + 0.1 * sin(flutterPhase));
`

interface WindDisplacement {
  readonly programKey: string
  readonly uniforms: Readonly<Record<string, MotionClock>>
  readonly declarations: string
  readonly worldXZ: string
}

export function applyLocalWind<T extends MeshStandardMaterial | MeshDepthMaterial>(material: T, kind: PlantWindKind, clock: MotionClock, displacement?: WindDisplacement): T {
  const { anchor, tip, bend } = PLANT_WIND[kind]
  const profile = { value: new Vector3(anchor, tip, bend) }
  const declarations = displacement
    ? `
${displacement.declarations}`
    : ''
  const extraDrift = displacement
    ? `drift += ${displacement.worldXZ};
`
    : ''
  const depth = material instanceof MeshDepthMaterial
  const positionCode = 'transformed += windInverse * vec3(drift.x,0.,drift.y) * weight * weight;'
  const pulse = BEND_GLSL + extraDrift + 'mat3 windInverse = inverse(mat3(windWorld));'
  return extendMaterialShader<T>(material, displacement?.programKey ?? 'rooted-wind', (shader) => {
    shader.uniforms.uLocalMotionTime = clock
    shader.uniforms.uWindProfile = profile
    Object.assign(shader.uniforms, displacement?.uniforms)
    shader.vertexShader = addShaderCode(
      shader.vertexShader,
      'common',
      `${WIND_GLSL}
uniform vec3 uWindProfile;${declarations}`,
    )
    if (!depth)
      shader.vertexShader = addShaderCode(
        shader.vertexShader,
        'beginnormal_vertex',
        pulse +
          `
      float weightSlope = rawWeight > 0. && rawWeight < 1. ? 2. * weight * invSpan : 0.;
      vec2 slope = drift * weightSlope + windForce * (.42 * cos(flutterPhase) * weight * weight);
      vec3 localShear = windInverse * vec3(slope.x,0.,slope.y);
      objectNormal.y -= dot(objectNormal, localShear) / max(.25,1.+localShear.y);
    `,
      )
    shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', (depth ? pulse : '') + positionCode)
  })
}

export function expandWindBounds(mesh: InstancedMesh, kind: PlantWindKind) {
  const bend = PLANT_WIND[kind].bend
  const delta = new Vector3(WIND_DIRECTION[0] * bend, 0, WIND_DIRECTION[1] * bend)
  const box = mesh.boundingBox!
  box.union(box.clone().translate(delta))
  mesh.boundingSphere!.radius += bend
}

export function maxWindDisplacement(kind: PlantWindKind) {
  return PLANT_WIND[kind].bend
}
