import type { MeshStandardMaterialParameters } from 'three'

import { MeshStandardMaterial, Vector2 } from 'three'

import { STENCIL_LAYER, SURFACE_LAYERS, SURFACE_RECIPES, surfaceTextures, type SurfaceFamily } from './surfaceTextures'

interface SurfaceOptions {
  readonly mapping?: 'cylinder'
  readonly horizontalRibs?: boolean
  readonly meters?: readonly [number, number]
  readonly strength?: number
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
`

const varyings = /* glsl */ `
  varying vec3 vFinishPosition;
  varying vec3 vFinishNormal;
  varying vec3 vFinishUv;
`

const surfaceUniforms = /* glsl */ `
  uniform highp sampler2DArray uFinishColor;
  uniform highp sampler2DArray uFinishRelief;
  uniform vec2 uFinishMeters;
  uniform float uFinishLayer;
  uniform float uFinishStrength;
  uniform float uFinishCylinder;
  uniform float uFinishHorizontalRibs;
  uniform float uFinishWaterline;
  uniform float uFinishStencil;

  vec3 finishNormal(vec3 n, vec2 slope, vec2 uv) {
    vec3 dx = dFdx(-vViewPosition);
    vec3 dy = dFdy(-vViewPosition);
    vec2 du = dFdx(uv);
    vec2 dv = dFdy(uv);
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
  float circumference = 6.2831853 * vFinishUv.z;
  vec2 surfaceUv;
  if (cylinderWall) {
    float cycles = max(1.0, floor(circumference / uFinishMeters.x + 0.5));
    surfaceUv = vec2(vFinishUv.x * cycles, surfaceP.y / uFinishMeters.y);
  } else {
    surfaceUv = (upperFace ? surfaceP.xz : (axis.x >= axis.z ? surfaceP.zy : surfaceP.xy)) / uFinishMeters;
  }
  if (uFinishHorizontalRibs > 0.5) surfaceUv = surfaceUv.yx;
  vec4 finishColor = texture(uFinishColor, vec3(surfaceUv, uFinishLayer));
  vec4 finishRelief = texture(uFinishRelief, vec3(surfaceUv, uFinishLayer));

  // The broad component breaks up repeating panels in the distance.
  float tide = 0.62 * sin(dot(surfaceP, vec3(0.17, 0.38, 0.092)) / sqrt(uFinishMeters.x));
  tide += 0.38 * cos(dot(surfaceP, vec3(0.39, 0.115, -0.23)) / sqrt(uFinishMeters.y));
  vec3 coating = diffuseColor.rgb * finishColor.rgb * (1.24 + tide * 0.075);
  vec3 substrate = mix(vec3(0.074, 0.088, 0.087), vec3(0.17, 0.091, 0.046), clamp(finishColor.a * 2.7, 0.0, 1.0));
  coating = mix(coating, substrate, finishRelief.a);
  if (uFinishWaterline > -1000.0) {
    float band = 1.0 - smoothstep(0.14, 2.1, abs(surfaceP.y - uFinishWaterline + tide * 0.28));
    coating = mix(coating, coating * vec3(0.58, 0.64, 0.61), band * 0.62);
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, coating, uFinishStrength);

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
    const { mapping, horizontalRibs, meters = SURFACE_RECIPES[this.surfaceFamily].meters, strength = 1, waterline = -2000, stencil = -1 } = this.surfaceOptions
    Object.assign(shader.uniforms, {
      uFinishColor: { value: color },
      uFinishRelief: { value: relief },
      uFinishMeters: { value: new Vector2(...meters) },
      uFinishLayer: { value: SURFACE_LAYERS[this.surfaceFamily] },
      uFinishCylinder: { value: Number(mapping === 'cylinder') },
      uFinishHorizontalRibs: { value: Number(!!horizontalRibs) },
      uFinishStrength: { value: strength },
      uFinishWaterline: { value: waterline },
      uFinishStencil: { value: stencil },
    })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + varyings).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + surfaceVertex)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + varyings + surfaceUniforms)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + surfaceColor)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (finishRelief.b - 0.49 + finishColor.a * 0.17) * 0.54 * uFinishStrength, 0.075, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.65, finishRelief.a * uFinishStrength);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = finishNormal(normal, (finishRelief.rg * 2.0 - 1.0) * uFinishStrength * 1.4, surfaceUv);')
  }

  override customProgramCacheKey() {
    return 'cinderfront-metered-surface-v1'
  }
}
