import { DoubleSide, MeshStandardMaterial } from 'three'

import { applyDawnHaze } from '@/scene/lighting/dawn'
import { SurfaceMaterial } from '@/scene/materials/SurfaceMaterial'

import { applyLandscapeSurface } from '../landscape/landscapeMaterial'
import { applyRoadShoulder } from '../landscape/roadShoulder'
import { drainageFinish } from '../stage10a/drainageFinishes'
import { pavingFinish } from '../stage10a/siteWear'
import { applyCoastSediment, applyLandingSand } from '../stage10c/landingSand'
import { FUEL_TANKS } from './stage2Data'

export type TankWallId = (typeof FUEL_TANKS)[number]['id'] | 'fuel-firewater-tank'

function createTankWalls() {
  const walls = {} as Record<TankWallId, SurfaceMaterial>
  const ids = [...FUEL_TANKS.map((tank) => tank.id), 'fuel-firewater-tank'] as const
  for (const [stencil, id] of ids.entries()) {
    const color = id === 'fuel-firewater-tank' ? '#728d89' : '#96978a'
    walls[id] = new SurfaceMaterial('tank', { color, metalness: 0.16, roughness: 0.72 }, { mapping: 'cylinder', stencil })
  }
  return walls
}

export function createStage2Materials() {
  const matte = { metalness: 0, roughness: 0.94 } as const
  const structure = { metalness: 0.18, roughness: 0.74 } as const

  return {
    terrain: applyDawnHaze(applyLandingSand(applyLandscapeSurface(new SurfaceMaterial('soil', { metalness: 0, roughness: 0.96, side: DoubleSide, vertexColors: true }, { mapping: 'ground', strength: 0.4 }), 0.55, true))),
    dryWash: drainageFinish(true),
    linedRunoff: drainageFinish(false),
    coastRock: applyDawnHaze(applyCoastSediment(applyLandscapeSurface(new MeshStandardMaterial({ color: '#595244', flatShading: true, ...matte }), 0.26))),
    ocean: new MeshStandardMaterial({ color: '#244e5c', metalness: 0.08, roughness: 0.32, side: DoubleSide }),
    harborWater: new MeshStandardMaterial({ color: '#315c63', metalness: 0.04, opacity: 0.9, roughness: 0.42, transparent: true }),
    shallowWater: new MeshStandardMaterial({ color: '#477b7d', metalness: 0.02, opacity: 0.72, roughness: 0.52, transparent: true }),
    intertidalWater: new MeshStandardMaterial({ color: '#6e8176', metalness: 0.01, opacity: 0.55, roughness: 0.68, transparent: true }),
    sand: applyDawnHaze(applyLandingSand(applyLandscapeSurface(new MeshStandardMaterial({ color: '#917e55', ...matte }), 0.2), true)),
    asphalt: applyRoadShoulder(applyLandscapeSurface(new SurfaceMaterial('asphalt', { color: '#51534d', metalness: 0.02, roughness: 0.88 }, { mapping: 'ground', strength: 0.71 }), 0.27), true),
    gravel: applyRoadShoulder(applyLandscapeSurface(new SurfaceMaterial('ballast', { color: '#827660', ...matte }, { mapping: 'ground', strength: 0.68 }), 0.31)),
    hardstand: pavingFinish(new SurfaceMaterial('slab', { color: '#787670', metalness: 0.01, roughness: 0.9 }, { mapping: 'ground', strength: 0.59 }), true),
    concrete: new SurfaceMaterial('slab', { color: '#828279', metalness: 0.01, roughness: 0.88 }, { strength: 0.69 }),
    weatheredConcrete: new SurfaceMaterial('concrete', { color: '#686a61', metalness: 0, roughness: 0.96 }, { waterline: 0.7, meters: [20, 16], strength: 0.8 }),
    steel: new SurfaceMaterial('metal', { color: '#4e5757', ...structure }),
    darkSteel: new SurfaceMaterial('metal', { color: '#343b3c', metalness: 0.24, roughness: 0.68 }),
    paintedSteel: new SurfaceMaterial('paint', { color: '#747f75', ...structure }, { exposure: 0.42 }),
    warehouseWall: new SurfaceMaterial('cladding', { color: '#849089', metalness: 0.17, roughness: 0.72 }, { exposure: 0.43 }),
    warehouseRoof: new SurfaceMaterial('roof', { color: '#61716f', metalness: 0.24, roughness: 0.69 }, { exposure: 0.56 }),
    serviceGlass: new SurfaceMaterial('glass', { color: '#426165', metalness: 0.23, roughness: 0.26, emissive: '#445e63', emissiveIntensity: 0.22 }, { exposure: 0.12, strength: 0.57 }),
    serviceRubber: new SurfaceMaterial('rubber', { color: '#474741', roughness: 0.94, metalness: 0 }),
    warehouseDoor: new SurfaceMaterial('cladding', { color: '#525c59', metalness: 0.22, roughness: 0.72 }, { horizontalRibs: true, meters: [10, 5.4], exposure: 0.43 }),
    ...createTankWalls(),
    tankTop: new SurfaceMaterial('roof', { color: '#929080', metalness: 0.12, roughness: 0.78 }, { strength: 0.58 }),
    pipeline: new SurfaceMaterial('pipe', { color: '#71664f', metalness: 0.27, roughness: 0.68 }, { mapping: 'cylinder' }),
    rail: new SurfaceMaterial('metal', { color: '#343737', metalness: 0.55, roughness: 0.48 }, { strength: 0.63 }),
    tie: new MeshStandardMaterial({ color: '#423c33', ...matte }),
    berm: new MeshStandardMaterial({ color: '#6d644f', flatShading: true, ...matte }),
    bunker: new SurfaceMaterial('concrete', { color: '#6b6d59', metalness: 0.03, roughness: 0.93 }, { meters: [9.4, 6.8] }),
    fence: new SurfaceMaterial('metal', { color: '#4d5351', metalness: 0.32, roughness: 0.66 }, { strength: 0.65 }),
    utilityPole: new SurfaceMaterial('paint', { color: '#414644', metalness: 0.22, roughness: 0.72 }, { strength: 0.64 }),
    cable: new SurfaceMaterial('metal', { color: '#252928', metalness: 0.2, roughness: 0.72 }, { strength: 0.48 }),
    scrub: new MeshStandardMaterial({ color: '#555a38', flatShading: true, ...matte }),
    grass: new MeshStandardMaterial({ color: '#736b3f', flatShading: true, side: DoubleSide, ...matte }),
    warning: new MeshStandardMaterial({ color: '#a14d30', emissive: '#5f1f10', emissiveIntensity: 0.55, roughness: 0.68 }),
    stripe: new MeshStandardMaterial({ color: '#b49d68', emissive: '#332813', emissiveIntensity: 0.12, roughness: 0.82 }),
  }
}

export type Stage2Materials = ReturnType<typeof createStage2Materials>
