import { Color } from 'three'

import { WATER_NORMAL_GLSL } from '../stage4c/coastalWater'

function tint(color: string) {
  return (
    'vec3(' +
    new Color(color)
      .toArray()
      .map((c) => c.toFixed(7))
      .join(',') +
    ')'
  )
}

export const COASTAL_RESPONSE_GLSL = /* glsl */ `
  vec3 coastalBody(vec3 region) {
    return mix(mix(${tint('#244756')}, ${tint('#38565b')}, region.x), ${tint('#628578')}, min(1., region.y * .73 + region.z * .23));
  }

  vec2 coastalSlope(vec2 vCoastalXZ, float uCoastalTime, vec3 region, float attenuation) {
    vec2 slope = vec2(0.);
    float drift = sin(dot(vCoastalXZ,vec2(.018,-.033)) - uCoastalTime * .19);
    vec2 waveXZ = vCoastalXZ + vec2(4.7,2.6) * drift;
    ${WATER_NORMAL_GLSL.replaceAll('vCoastalXZ', 'waveXZ')}
    float footprint = max(length(dFdx(vCoastalXZ)), length(dFdy(vCoastalXZ)));
    float broad = 1. - .88 * smoothstep(22., 145., footprint);
    float wind = 1. - smoothstep(.65, 4.4, footprint);
    float capillary = 1. - smoothstep(.22, 1.65, footprint);
    vec2 crossing = vec2(.78, -.626);
    vec2 breeze = vec2(.44, .898);
    float ripple = dot(vCoastalXZ, crossing) * 1.08 - uCoastalTime * 1.77 + .65 * drift;
    float detail = dot(vCoastalXZ, breeze) * 2.87 - uCoastalTime * 2.38;
    // Crossing directions and envelope keep the grazing highlights irregular.
    slope = slope * broad * (.83 - .46 * region.x)
      + (.64 + .31 * sin(dot(vCoastalXZ, breeze) * .082 - .17 * uCoastalTime))
        * (.038 * crossing * cos(ripple) * wind + .019 * breeze * cos(detail) * capillary);
    return slope * attenuation;
  }
`

/** Reflection uses the visible sky and the direct-light shadow term. The
 * stock broad point specular is reduced to leave room for a narrow sun path. */
export const WATER_LIGHT_GLSL = /* glsl */ `
  vec3 waterNormal = normalize(transpose(mat3(viewMatrix)) * normal);
  vec3 waterView = normalize(transpose(mat3(viewMatrix)) * vViewPosition);
  vec3 waterRay = reflect(-waterView, waterNormal);
  float waterGrazing = 1. - clamp(dot(waterNormal, waterView), 0., 1.);
  float fresnel = pow(waterGrazing, 4.);
  vec3 reflectedSky = dawnSkyColor(waterRay);
  float sunAxis = max(0., dot(waterRay, dawnSun));
  float sunlight = smoothstep(.01, .19, dot(reflectedLight.directDiffuse, vec3(.22,.68,.10)));
  float roughReflection = mix(.56,.28,waterShelter);
  float glint = pow(sunAxis, mix(198., 330., waterShelter)) * mix(.32,.47,waterShelter) * sunlight;
  vec3 waterBase = max(vec3(0.), gl_FragColor.rgb - reflectedLight.directSpecular * .87);
  gl_FragColor.rgb = mix(waterBase, reflectedSky * mix(.42,.69, sunlight), mix(.075, .82, fresnel) * waterReflectance)
    + dawnSunColor * (glint + roughReflection * .044 * pow(sunAxis, 26.) * sunlight) * waterReflectance;
`
