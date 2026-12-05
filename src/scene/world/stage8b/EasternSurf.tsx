import { useEffect, useMemo } from 'react'
import { Color, MeshStandardMaterial } from 'three'

import type { MotionClock } from './motionClock'

import { applyDawnHaze } from '../../lighting/dawn'
import { WATER_LIGHT_GLSL } from '../stage10c/dawnWater'
import { createEastSurfGeometry, SURF_GLSL, surfUniforms, type SurfSite } from './surf'

function createWaveMaterial(clock: MotionClock, site: SurfSite) {
  const material = new MeshStandardMaterial({ transparent: true, depthWrite: false, flatShading: true, roughness: 0.52, metalness: 0.015 })
  const shape = surfUniforms(site)
  const tones = {
    uSwell: { value: new Color('#2d6068') },
    uShallows: { value: new Color('#528579') },
    uFoam: { value: new Color(site === 'frontage' ? '#e5e9da' : '#d6e1d8') },
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLocalMotionTime = clock
    Object.assign(shader.uniforms, shape, tones)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${SURF_GLSL}
varying float vForeshoreHeight;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vEastSurf = uv;
        vForeshoreHeight = position.y;
        EastSurfState surf = eastSurfState(uv.x);
        float relativeFront = uv.y - surf.front;
        float shoaling = 1.0 - 0.92 * smoothstep(-1.0, 5.0, uv.y);
        float crest = shoaling * surf.swell * eastRidge(relativeFront, surf.breaking) * (0.62 + 0.40 * surf.breaking);
        float film = eastFilm(relativeFront, surf) * mix(0.115, 0.048, smoothstep(0.67, 0.93, surf.phase));
        transformed.y += eastSurfEdge(uv) * (crest + film);
      `,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        ${SURF_GLSL}
        varying float vForeshoreHeight;
        uniform vec3 uSwell;
        uniform vec3 uShallows;
        uniform vec3 uFoam;
        float surfGrain(vec2 p) {
          p = fract(p * vec2(123.34, 345.45));
          p += dot(p, p + 34.345);
          return fract(p.x * p.y);
        }
        float surfNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
          return mix(mix(surfGrain(i), surfGrain(i + vec2(1.0, 0.0)), f.x),
                     mix(surfGrain(i + vec2(0.0, 1.0)), surfGrain(i + vec2(1.0, 1.0)), f.x), f.y);
        }
      `,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        EastSurfState surf = eastSurfState(vEastSurf.x);
        float crossShore = vEastSurf.y;
        float relativeFront = crossShore - surf.front;
        float edge = eastSurfEdge(vEastSurf) * (1. - smoothstep(.7, 2.1, vForeshoreHeight));
        float crest = surf.swell * eastRidge(relativeFront, surf.breaking);
        float film = eastFilm(relativeFront, surf);
        float along = vEastSurf.x * uSurfShape.x;
        float foamPatch = surfNoise(vec2(along * .16 - 1.5 * surf.phase, relativeFront * .21 + surf.phase * 2.));
        float ragged = surfNoise(vec2(along * .43, crossShore * .41));
        float detail = 1. - smoothstep(.30,1.7,length(fwidth(vec2(along,crossShore))));
        float froth = surfNoise(vec2(along * .83 + relativeFront * .25, relativeFront * 1.48 - surf.phase * 7.));
        float face = relativeFront + (ragged - .5) * 2.8;
        float crestWidth = max(.6,length(fwidth(face)));
        float lip = 1. - smoothstep(.21, 1.4 + ragged * 1.3 + crestWidth * .52, abs(face + .14));
        float trailing = smoothstep(-11., -1.3, relativeFront) * (1. - smoothstep(-.2, 1.9, relativeFront));
        float lace = smoothstep(.26,.79, mix(.49,froth,detail) * .52 + ragged * .22 + foamPatch * .26);
        float gaps = .17 + .83 * smoothstep(.24,.68,foamPatch + ragged * .17);
        float spill = surf.wash * (.89 - .52 * smoothstep(.67,.94,surf.phase));
        float foam = clamp((surf.breaking * lip * (.57 + .43 * ragged) + spill * (lip * .46 + .70 * trailing * lace)) * gaps, 0., 1.);
        float shallow = smoothstep(-39.0, 2.0, crossShore);
        vec3 water = mix(uSwell, uShallows, shallow);
        water *= 0.91 + 0.46 * crest + 0.14 * ragged;
        diffuseColor.rgb = mix(water, uFoam, smoothstep(0.05, 0.75, foam));
        diffuseColor.a = edge * clamp(max(.66 * crest, (.36 + .18 * foamPatch) * film) + .93 * foam, 0., .95);
        float waterShelter = .30;
        float waterReflectance = .58 * (1. - foam);
      `,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.48, 0.88, foam);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uFoam * (foam * 0.17 + 0.035 * crest * crest);')
  }
  material.customProgramCacheKey = () => 'dawn-surf'
  return applyDawnHaze(material, WATER_LIGHT_GLSL)
}

function createDampMaterial(clock: MotionClock, site: SurfSite) {
  const material = new MeshStandardMaterial({ color: '#655741', roughness: 0.59, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  const shape = surfUniforms(site)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLocalMotionTime = clock
    Object.assign(shader.uniforms, shape)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEastSurf; varying float vForeshoreHeight;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEastSurf = uv; vForeshoreHeight = position.y;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${SURF_GLSL}
varying float vForeshoreHeight;`,
      )
      .replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>
        EastSurfState surf = eastSurfState(vEastSurf.x);
        float d = vEastSurf.y;
        float exposed = smoothstep(surf.front - 0.65, surf.front + 1.65, d);
        float wavering = 1.2 * sin(vEastSurf.x * 39.) + .53 * sin(vEastSurf.x * 91. + d * .31);
        float reached = 1. - smoothstep(surf.runup - 1.6, surf.runup + .85, d + wavering);
        float ripples = .80 + .20 * sin(d * 1.09 + vEastSurf.x * 36.5) * cos(d * .65 - vEastSurf.x * 17.);
        float lowBeach = 1. - smoothstep(.77,2.1,vForeshoreHeight);
        diffuseColor.a *= .63 * eastSurfEdge(vEastSurf) * surf.damp * reached * exposed * smoothstep(0.,2.,d) * ripples * lowBeach;
      `,
      )
  }
  material.customProgramCacheKey = () => 'dawn-surf-damp'
  return applyDawnHaze(material)
}

const STRIPS = [
  { site: 'pocket', group: 'stage8b-eastern-surf', wet: '8b-east-damp-sand', swell: '8b-east-swell-and-wash' },
  { site: 'frontage', group: 'stage8d-east-frontage', wet: '8d-east-frontage-damp', swell: '8d-east-frontage-wash' },
  { site: 'west', group: 'stage10c-west-frontage', wet: '10c-west-damp-sand', swell: '10c-west-shore-wash' },
] as const

export function EasternSurf({ clock }: { clock: MotionClock }) {
  const resources = useMemo(
    () =>
      STRIPS.map((strip) => ({
        name: strip.group,
        wet: { name: strip.wet, geometry: createEastSurfGeometry(true, strip.site), material: createDampMaterial(clock, strip.site) },
        swell: { name: strip.swell, geometry: createEastSurfGeometry(false, strip.site), material: createWaveMaterial(clock, strip.site) },
      })),
    [clock],
  )
  useEffect(
    () => () => {
      for (const { wet, swell } of resources) {
        wet.geometry.dispose()
        wet.material.dispose()
        swell.geometry.dispose()
        swell.material.dispose()
      }
    },
    [resources],
  )
  return (
    <>
      {resources.map(({ name, wet, swell }) => (
        <group key={name} name={name} dispose={null}>
          <mesh {...wet} renderOrder={2} receiveShadow />
          <mesh {...swell} renderOrder={3} receiveShadow />
        </group>
      ))}
    </>
  )
}
