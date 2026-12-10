import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial, type Group } from 'three'

import type { Stage2Materials } from '../stage2/stage2Materials'

import { applyDawnHaze } from '../../lighting/dawn'
import { addShaderCode, extendMaterialShader } from '../../materials/shaderExtensions'
import { createEnvironmentResponseGroup, createEnvironmentUserData } from '../stage2/environment/responseGroups'
import { coastalFragments } from './coastalRemnantLayout'
import { batchFixtures } from './fixtures'
import { useSceneryRanges } from './sceneryRanges'

function sandDeposit() {
  const material = new MeshStandardMaterial({ color: '#9c825f', roughness: 0.96, transparent: true, depthWrite: false, opacity: 0.62, polygonOffset: true, polygonOffsetFactor: -1 })
  return applyDawnHaze(
    extendMaterialShader(material, 'remnant-sand-deposit', (shader) => {
      shader.vertexShader = addShaderCode(shader.vertexShader, 'common', 'attribute vec2 depositSpace; varying vec2 vDebrisDeposit;')
      shader.vertexShader = addShaderCode(shader.vertexShader, 'begin_vertex', 'vDebrisDeposit = depositSpace;')
      shader.fragmentShader = addShaderCode(shader.fragmentShader, 'common', 'varying vec2 vDebrisDeposit;')
      shader.fragmentShader = addShaderCode(
        shader.fragmentShader,
        'color_fragment',
        /* glsl */ `
      vec2 stain = vDebrisDeposit;
      float deposited = sin(stain.x*56.+sin(stain.y*21.)*.7) * cos(stain.y*90.-stain.x*24.);
      float grain = deposited * (1. - smoothstep(.02,.12,length(fwidth(stain))));
      float edge = length(stain * vec2(1.,1.19)) + sin(stain.x*19. + stain.y*23.)*.09;
      diffuseColor.a *= (1. - smoothstep(.47, .92, edge)) * (.68 + .23 * sin(stain.y*17.-stain.x*8.));
      diffuseColor.rgb *= .89 + .14 * grain + .11 * sin(stain.x*8. + stain.y * 9.);
    `,
      )
    }),
  )
}

const response = createEnvironmentResponseGroup('beachhead-remains', 'region_e_remote_beachhead', 'barrier')
const remnantDrawRanges = (root: Group) => root.children.map((object) => ({ object, distance: 2200 }))

export function CoastalRemnants({ materials }: { materials: Stage2Materials }) {
  const root = useSceneryRanges(remnantDrawRanges)
  const resources = useMemo(() => {
    const { layouts, shapes } = coastalFragments()
    const sites = layouts.map((site) => ({ ...site, meshes: batchFixtures(site.id, site.parts, materials, true) }))
    const sand = sandDeposit()
    return {
      sites,
      sand,
      dispose() {
        for (const site of sites) {
          site.stain.dispose()
          site.meshes.forEach((mesh) => mesh.dispose())
        }
        shapes.forEach((shape) => shape.dispose())
        sand.dispose()
      },
    }
  }, [materials])
  useEffect(() => () => resources.dispose(), [resources])
  return (
    <group ref={root} name="stage10d-coastal-remnants" dispose={null}>
      {resources.sites.map(({ id, meshes, stain, parts }) => (
        <group key={id} name={id} userData={createEnvironmentUserData(id, response, parts.length)}>
          <mesh name={id + ':settled-sand'} geometry={stain} material={resources.sand} receiveShadow />
          {meshes.map((mesh) => (
            <primitive key={mesh.name} object={mesh} />
          ))}
        </group>
      ))}
    </group>
  )
}
