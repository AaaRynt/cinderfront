import { Box3, Color, DoubleSide, MeshDepthMaterial, MeshStandardMaterial, PlaneGeometry, RGBADepthPacking, Sphere, Vector2, Vector3 } from 'three'

import type { WorldPosition, XZPoint } from '../worldData'

import { applyDawnHaze } from '../../lighting/dawn'
import { addShaderCode, extendMaterialShader } from '../../materials/shaderExtensions'
import { GUST_PERIOD_SECONDS, localMotionTime, type MotionClock } from '../stage8b/motionClock'
import { WIND_DIRECTION, WIND_GLSL } from '../stage8b/wind'

export const WASP_FLAG_ATTACHMENT = [13.7, 40.45, -18.45] as const
export const FLAG_SIZE = { attacker: [4.8, 2.46], defender: [3.7, 2.15] } as const
export type FlagSide = keyof typeof FLAG_SIZE

const palettes = {
  attacker: ['#244258', '#e4d57f', '#bb632b'],
  defender: ['#254c49', '#d4dfc4', '#659486'],
} as const

/** Both color and depth use this curve; local x=0 stays on the halyard. */
const CLOTH_GLSL = /* glsl */ `
  varying vec2 vFlagUV;
  uniform vec2 uFlagSize;
  ${WIND_GLSL}
  vec3 flagCloth(vec2 coord, float phase, float gust) {
    float u = coord.x, v = 1. - coord.y;
    float loose = u * u;
    float roll = sin(u * 13. + v * 2.1 - phase * 2.);
    float flutter = sin(u * 22. - v * 3.2 - phase * 5.);
    float reach = uFlagSize.x * u * (.89 + .095 * gust - .015 * loose * roll);
    float sag = uFlagSize.y * loose * (-(.19 - .105 * gust) + .048 * roll + .019 * flutter);
    float wave = uFlagSize.y * (u * (.10 + .23 * gust) * roll + .051 * loose * flutter);
    return vec3(reach, -.095 - v * uFlagSize.y + sag, wave);
  }
`

export function flagClothPoint(side: FlagSide, coordinate: XZPoint, runtime: number, world: XZPoint): WorldPosition {
  const [width, height] = FLAG_SIZE[side]
  const [u, heightFraction] = coordinate
  const v = 1 - heightFraction
  const cycle = (Math.PI * 2 * localMotionTime(runtime)) / GUST_PERIOD_SECONDS - 0.073 * (world[0] * WIND_DIRECTION[0] + world[1] * WIND_DIRECTION[1])
  const gust = 0.16 + 0.84 * (0.5 + 0.5 * Math.sin(cycle)) ** 2
  const roll = Math.sin(u * 13 + v * 2.1 - cycle * 2)
  const flutter = Math.sin(u * 22 - v * 3.2 - cycle * 5)
  return [width * u * (0.89 + 0.095 * gust - 0.015 * u * u * roll), -0.095 - v * height + height * u * u * (-(0.19 - 0.105 * gust) + 0.048 * roll + 0.019 * flutter), height * (u * (0.1 + 0.23 * gust) * roll + 0.051 * u * u * flutter)]
}

function attachCloth<T extends MeshStandardMaterial | MeshDepthMaterial>(material: T, side: FlagSide, clock: MotionClock): T {
  const size = new Vector2(...FLAG_SIZE[side])
  const depth = material instanceof MeshDepthMaterial
  const phase = 'float flagPhase = localWindPhase(modelMatrix[3].xz); float flagGust = localWindGust(modelMatrix[3].xz);'
  return extendMaterialShader(material, 'ownership-cloth', (shader) => {
    shader.uniforms.uLocalMotionTime = clock
    shader.uniforms.uFlagSize = { value: size }
    shader.vertexShader = addShaderCode(shader.vertexShader, 'common', CLOTH_GLSL)
    if (!depth)
      shader.vertexShader = addShaderCode(
        shader.vertexShader,
        'beginnormal_vertex',
        phase +
          /* glsl */ `
      vec3 flagRest = flagCloth(uv,flagPhase,flagGust);
      vec3 flagRight = flagCloth(uv + vec2(.006,0.),flagPhase,flagGust) - flagRest;
      vec3 flagUp = flagCloth(uv + vec2(0.,.006),flagPhase,flagGust) - flagRest;
      objectNormal = normalize(cross(flagRight,flagUp));
    `,
      )
    shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', (depth ? phase : '') + 'vFlagUV = uv; transformed = flagCloth(uv,flagPhase,flagGust);')
  })
}

const FLAG_DESIGN_GLSL = /* glsl */ `
  uniform vec3 uFlagField;
  uniform vec3 uFlagInk;
  uniform vec3 uFlagTrim;
  uniform float uDefenderCloth;
  varying vec2 vFlagUV;

  float clothStroke(float d) {
    float aa = max(.004,fwidth(d));
    return 1. - smoothstep(-aa,aa,d);
  }

  vec3 flagPigment(vec2 p) {
    vec3 field = uFlagField;
    if (uDefenderCloth > .5) {
      // Pale split lozenge above a broken waterside stripe.
      float rhombus = abs(p.x - .42) * 1.45 + abs(p.y - .56) * .92;
      float device = clothStroke(rhombus - .265) * (1. - clothStroke(abs(p.y - .55 + .14 * (p.x - .42)) - .042));
      float stripe = clothStroke(abs(p.y - .196) - .051) * smoothstep(.11,.15,p.x);
      field = mix(field,uFlagTrim,max(stripe,clothStroke(p.x - .115)));
      field = mix(field,uFlagInk,device);
    } else {
      // Two staggered amber strokes and a pale carry stripe.
      float u = p.x - .37;
      float flash = abs(p.y - .58 - .95 * min(u, 0.) + .62 * max(u,0.));
      float lower = abs(p.y - .40 - .73 * min(u + .04, 0.) + .52 * max(u + .04,0.));
      float device = (clothStroke(flash - .061) + .74 * clothStroke(lower - .037)) * smoothstep(.13,.17,p.x) * (1. - smoothstep(.58,.63,p.x));
      float stripe = clothStroke(abs(p.y - .164) - .048) * smoothstep(.07,.11,p.x);
      field = mix(field,uFlagTrim,clamp(device,0.,1.));
      field = mix(field,uFlagInk,stripe);
    }
    float textile = 1. + (.028 * sin(p.x * 690.) * sin(p.y * 530.)) * (1. - smoothstep(.005,.022,length(fwidth(p))));
    return field * textile;
  }
`

export function createOwnershipCloth(side: FlagSide, clock: MotionClock) {
  const dimensions = FLAG_SIZE[side]
  const geometry = new PlaneGeometry(1, 1, 22, 9)
  const bounds = new Box3(new Vector3(0, -0.12 - dimensions[1] * 1.27, -dimensions[1] * 0.39), new Vector3(dimensions[0] * 1.01, dimensions[1] * 0.075, dimensions[1] * 0.39))
  geometry.boundingBox = bounds
  geometry.boundingSphere = bounds.getBoundingSphere(new Sphere())
  const cloth = attachCloth(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.86 }), side, clock)
  const visible = applyDawnHaze(
    extendMaterialShader(cloth, 'ownership-design', (shader) => {
      const [base, ink, trim] = palettes[side]
      shader.uniforms.uFlagField = { value: new Color(base) }
      shader.uniforms.uFlagInk = { value: new Color(ink) }
      shader.uniforms.uFlagTrim = { value: new Color(trim) }
      shader.uniforms.uDefenderCloth = { value: side === 'defender' ? 1 : 0 }
      shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', FLAG_DESIGN_GLSL)
      shader.fragmentShader = addShaderCode(shader.fragmentShader, 'color_fragment', 'diffuseColor.rgb = flagPigment(vFlagUV);')
      shader.fragmentShader = addShaderCode(shader.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance += diffuseColor.rgb * .095;')
    }),
  )
  const depth = attachCloth(new MeshDepthMaterial({ side: DoubleSide, depthPacking: RGBADepthPacking }), side, clock)
  return {
    geometry,
    visible,
    depth,
    dispose() {
      geometry.dispose()
      visible.dispose()
      depth.dispose()
    },
  }
}
