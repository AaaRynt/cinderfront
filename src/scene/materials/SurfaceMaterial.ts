import type { MeshStandardMaterialParameters } from 'three'

import { MeshStandardMaterial, Vector2 } from 'three'

import { addShaderCode } from './shaderExtensions'
import { STENCIL_LAYER, SURFACE_LAYERS, SURFACE_RECIPES, surfaceTextures, type SurfaceFamily } from './surfaceTextures'

interface SurfaceOptions {
  readonly mapping?: 'cylinder' | 'ground'
  readonly horizontalRibs?: boolean
  readonly meters?: readonly [number, number]
  readonly strength?: number
  readonly exposure?: number
  readonly waterline?: number
  readonly stencil?: number
}

const surfaceVertex = /* glsl */ `
  mat3 finishBasis = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    finishBasis *= mat3(instanceMatrix);
  #endif
  vec3 finishScale = vec3(length(finishBasis[0]), length(finishBasis[1]), length(finishBasis[2]));
  vFinishPosition = position * finishScale;
  vFinishNormal = normal / max(finishScale, vec3(0.0001));
  vFinishUv = vec3(uv, length(vFinishPosition.xz));
  vec3 finishOrigin = modelMatrix[3].xyz;
  #ifdef USE_INSTANCING
    finishOrigin = (modelMatrix * instanceMatrix[3]).xyz;
  #endif
  vFinishSeed = fract(dot(floor(finishOrigin * 0.79), vec3(0.061, 0.179, 0.283)));
`

const varyings = /* glsl */ `
  varying vec3 vFinishPosition;
  varying vec3 vFinishNormal;
  varying vec3 vFinishUv;
  varying float vFinishSeed;
`

const surfaceUniforms = /* glsl */ `
  uniform highp sampler2DArray uFinishColor;
  uniform highp sampler2DArray uFinishRelief;
  uniform vec2 uFinishMeters;
  uniform float uFinishLayer;
  uniform float uFinishStrength;
  uniform float uFinishCylinder;
  uniform float uFinishGround;
  uniform float uFinishExposure;
  uniform float uFinishHorizontalRibs;
  uniform float uFinishWaterline;
  uniform float uFinishStencil;

  vec3 finishNormal(vec3 n, vec2 slope, vec2 du, vec2 dv, vec3 dx, vec3 dy) {
    vec3 tangent = cross(dy, n) * du.x + cross(n, dx) * dv.x;
    vec3 bitangent = cross(dy, n) * du.y + cross(n, dx) * dv.y;
    float scale = inversesqrt(max(max(dot(tangent, tangent), dot(bitangent, bitangent)), 1e-12));
    return normalize(n + scale * (slope.x * tangent + slope.y * bitangent));
  }
`

const surfaceColor = /* glsl */ `
  vec3 surfaceP = vFinishPosition;
  vec3 axis = abs(vFinishNormal);
  bool upperFace = axis.y >= max(axis.x, axis.z);
  bool cylinderWall = uFinishCylinder > 0.5 && !upperFace;
  bool groundFinish = uFinishGround > 0.5;
  float circumference = 6.2831853 * vFinishUv.z;
  vec2 surfaceUv = groundFinish || upperFace ? surfaceP.xz : (axis.x >= axis.z ? surfaceP.zy : surfaceP.xy);
  surfaceUv /= uFinishMeters;
  if (cylinderWall) {
    float cycles = max(1.0, floor(circumference / uFinishMeters.x + 0.5));
    surfaceUv = vec2(vFinishUv.x * cycles, surfaceP.y / uFinishMeters.y);
  }
  float finishFootprint = max(length(dFdx(surfaceP)),length(dFdy(surfaceP)));
  float groundDetail = groundFinish ? 1.0-smoothstep(.11,.71,finishFootprint) : 1.0;
  float meteredStrength = groundDetail * uFinishStrength;
  float age = uFinishExposure < 0.0 ? 1.0 : uFinishExposure;
  if (uFinishExposure >= 0.0 && !groundFinish && !cylinderWall) surfaceUv.x += vFinishSeed;
  if (uFinishHorizontalRibs > 0.5) surfaceUv = surfaceUv.yx;
  vec2 finishDx = dFdx(surfaceUv), finishDy = dFdy(surfaceUv);
  vec4 finishColor = vec4(0.77,0.77,0.77,0.);
  vec4 finishRelief = vec4(.5,.5,.49,0.);
  if (meteredStrength > .002) {
    finishColor = textureGrad(uFinishColor, vec3(surfaceUv, uFinishLayer), finishDx, finishDy);
    finishRelief = textureGrad(uFinishRelief, vec3(surfaceUv, uFinishLayer), finishDx, finishDy);
  }
  float sideMix = 0.0;
  vec2 sideUvX = surfaceP.zy / uFinishMeters, sideUvZ = surfaceP.xy / uFinishMeters;
  vec2 sideDxX = dFdx(sideUvX), sideDyX = dFdy(sideUvX);
  vec2 sideDxZ = dFdx(sideUvZ), sideDyZ = dFdy(sideUvZ);
  vec2 sideSlopeX = vec2(0.0), sideSlopeZ = vec2(0.0);
  vec2 sideWeight = pow(axis.xz, vec2(5.0));
  sideWeight /= max(1e-8, sideWeight.x + sideWeight.y);
  if (groundFinish) {
    sideMix = groundDetail * smoothstep(0.28, 0.84, length(axis.xz) / max(0.01, length(axis)));
    if (sideMix > 0.005) {
      vec4 one = textureGrad(uFinishColor, vec3(sideUvX, uFinishLayer), sideDxX, sideDyX);
      vec4 two = textureGrad(uFinishColor, vec3(sideUvZ, uFinishLayer), sideDxZ, sideDyZ);
      vec4 reliefX = textureGrad(uFinishRelief, vec3(sideUvX, uFinishLayer), sideDxX, sideDyX);
      vec4 reliefZ = textureGrad(uFinishRelief, vec3(sideUvZ, uFinishLayer), sideDxZ, sideDyZ);
      finishColor = mix(finishColor, one * sideWeight.x + two * sideWeight.y, sideMix);
      finishRelief.ba = mix(finishRelief.ba, reliefX.ba * sideWeight.x + reliefZ.ba * sideWeight.y, sideMix);
      sideSlopeX = reliefX.rg * 2.0 - 1.0;
      sideSlopeZ = reliefZ.rg * 2.0 - 1.0;
    }
  }

  // The broad component breaks up repeating panels in the distance.
  float tide = 0.62 * sin(dot(surfaceP, vec3(0.17, 0.38, 0.092)) / sqrt(uFinishMeters.x));
  tide += 0.38 * cos(dot(surfaceP, vec3(0.39, 0.115, -0.23)) / sqrt(uFinishMeters.y));
  vec3 coating = diffuseColor.rgb * finishColor.rgb * (1.24 + (groundFinish ? 0.0 : tide * 0.075));
  vec3 substrate = mix(vec3(0.074, 0.088, 0.087), vec3(0.17, 0.091, 0.046), clamp(finishColor.a * 2.7, 0.0, 1.0));
  float exposedFinish = finishRelief.a * age;
  coating = mix(coating, substrate, exposedFinish);
  if (uFinishWaterline > -1000.0) {
    float band = 1.0 - smoothstep(0.14, 2.1, abs(surfaceP.y - uFinishWaterline + tide * 0.28));
    coating = mix(coating, coating * vec3(0.58, 0.64, 0.61), band * 0.62);
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, coating, meteredStrength);

  if (uFinishStencil >= 0.0 && cylinderWall) {
    float around = (fract(vFinishUv.x * 4.0) - 0.5) * circumference * 0.25;
    vec2 label = vec2(0.5 + around / 20.0, (vFinishUv.y - 0.55) * 2.85 + 0.5);
    vec2 labelDx = dFdx(label);
    vec2 labelDy = dFdy(label);
    if (all(greaterThanEqual(label, vec2(0.0))) && all(lessThanEqual(label, vec2(1.0)))) {
      vec2 cell = vec2(mod(uFinishStencil, 3.0), floor(uFinishStencil / 3.0)) * 40.0;
      vec2 tile = (cell + vec2(4.0, 5.0) + label * vec2(31.0, 29.0) + 0.5) / 128.0;
      vec4 mark = textureGrad(uFinishColor, vec3(tile, ${STENCIL_LAYER.toFixed(1)}), labelDx * vec2(31.0, 29.0) / 128.0, labelDy * vec2(31.0, 29.0) / 128.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, mark.rgb * 0.83, mark.a * 0.84);
    }
  }
`

/**
 * Standard lighting with an opaque finish sampled in mesh-local meters.
 * UVs only set the circumference for authored cylindrical parts.
 */
export class SurfaceMaterial extends MeshStandardMaterial {
  surfaceFamily: SurfaceFamily
  surfaceOptions: SurfaceOptions

  constructor(surfaceFamily: SurfaceFamily = 'paint', parameters?: MeshStandardMaterialParameters, surfaceOptions: SurfaceOptions = {}) {
    super(parameters)
    this.surfaceFamily = surfaceFamily
    this.surfaceOptions = surfaceOptions
  }

  override copy(source: MeshStandardMaterial): this {
    super.copy(source)
    if (source instanceof SurfaceMaterial) {
      this.surfaceFamily = source.surfaceFamily
      this.surfaceOptions = source.surfaceOptions
    }
    return this
  }

  override onBeforeCompile(shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
    const { color, relief } = surfaceTextures()
    const { mapping, horizontalRibs, meters = SURFACE_RECIPES[this.surfaceFamily].meters, strength = 1, exposure = -1, waterline = -2000, stencil = -1 } = this.surfaceOptions
    Object.assign(shader.uniforms, {
      uFinishColor: { value: color },
      uFinishRelief: { value: relief },
      uFinishMeters: { value: new Vector2(...meters) },
      uFinishLayer: { value: SURFACE_LAYERS[this.surfaceFamily] },
      uFinishCylinder: { value: Number(mapping === 'cylinder') },
      uFinishGround: { value: Number(mapping === 'ground') },
      uFinishExposure: { value: exposure },
      uFinishHorizontalRibs: { value: Number(!!horizontalRibs) },
      uFinishStrength: { value: strength },
      uFinishWaterline: { value: waterline },
      uFinishStencil: { value: stencil },
    })
    shader.vertexShader = addShaderCode(shader.vertexShader, 'common', varyings)
    shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', surfaceVertex)
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', varyings + surfaceUniforms)
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'color_fragment', surfaceColor)
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'roughnessmap_fragment', 'roughnessFactor = clamp(roughnessFactor + (finishRelief.b - 0.49 + finishColor.a * age * 0.17) * 0.54 * meteredStrength, 0.075, 1.0);')
    shader.fragmentShader = addShaderCode(shader.fragmentShader, 'metalnessmap_fragment', 'metalnessFactor = mix(metalnessFactor, 0.65, exposedFinish * meteredStrength);')
    shader.fragmentShader = addShaderCode(
      shader.fragmentShader,
      'normal_fragment_maps',
      `
      vec3 finishBaseNormal = normal;
      vec3 surfaceDx = dFdx(-vViewPosition), surfaceDy = dFdy(-vViewPosition);
      float finishStrength = meteredStrength * 1.4;
      normal = finishNormal(normal, (finishRelief.rg * 2.0 - 1.0) * finishStrength, finishDx, finishDy, surfaceDx, surfaceDy);
      if (sideMix > 0.005) {
        vec3 sideX = finishNormal(finishBaseNormal, sideSlopeX * finishStrength, sideDxX, sideDyX, surfaceDx, surfaceDy);
        vec3 sideZ = finishNormal(finishBaseNormal, sideSlopeZ * finishStrength, sideDxZ, sideDyZ, surfaceDx, surfaceDy);
        normal = normalize(mix(normal, sideX * sideWeight.x + sideZ * sideWeight.y, sideMix));
      }`,
    )
  }

  override customProgramCacheKey() {
    return 'cinderfront-metered-surface-v2'
  }
}
