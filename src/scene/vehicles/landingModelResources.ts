import { BoxGeometry, CylinderGeometry, DoubleSide, MeshStandardMaterial } from 'three'

import { SurfaceMaterial } from '@/scene/materials/SurfaceMaterial'
import { LCAC_SKIRT_PERIMETER } from '@/simulation/landingCraftData'

import { createLavArches, createLavFittings, createLavHull, createLavTurret, createLavWheel, createLavWheelFace, createLcacCabin, createLcacFan, createLcacMachinery, createLcacSkirt } from './landingModelGeometry'
import { createLandingFinishes } from './landingSurfaceFinish'
import { createPrismGeometryXZ } from './modelGeometry'

/** One owner for the two craft and eight payloads; individual meshes never dispose it. */
export function createLandingModelResources() {
  const textures = createLandingFinishes()
  const geometry = {
    box: new BoxGeometry(),
    cylinder: new CylinderGeometry(1, 1, 1, 12),
    skirt: createLcacSkirt(),
    platform: createPrismGeometryXZ(
      LCAC_SKIRT_PERIMETER.map(([x, z]) => [x * 0.965, z * 0.965]),
      0.12,
    ),
    fan: createLcacFan(),
    machinery: createLcacMachinery(),
    cabin: createLcacCabin(),
    wheel: createLavWheel(),
    wheelFace: createLavWheelFace(),
    hull: createLavHull(),
    turret: createLavTurret(),
    lavArches: createLavArches(),
    lavFittings: createLavFittings(),
    cannon: new CylinderGeometry(0.027, 0.038, 3.8, 8),
  }
  const material = {
    platform: new SurfaceMaterial('marine', { color: '#777c70', roughness: 0.84, metalness: 0.25 }, { meters: [7.5, 3.6] }),
    deck: new SurfaceMaterial('traction', { map: textures.deck, roughness: 0.93, metalness: 0.16 }, { meters: [3.9, 4.8], strength: 0.64 }),
    ramp: new SurfaceMaterial('traction', { map: textures.ramp, roughness: 0.84, metalness: 0.27 }, { meters: [4.2, 3.2], strength: 0.52 }),
    traction: new SurfaceMaterial('traction', { color: '#485349', roughness: 0.91, metalness: 0.27 }),
    skirt: new SurfaceMaterial('rubber', { map: textures.skirt, roughness: 0.99, side: DoubleSide }, { meters: [1.7, 0.64], strength: 0.58 }),
    machinery: new SurfaceMaterial('paint', { vertexColors: true, roughness: 0.76, metalness: 0.22 }),
    duct: new SurfaceMaterial('metal', { vertexColors: true, roughness: 0.67, metalness: 0.32 }),
    blade: new SurfaceMaterial('metal', { color: '#576259', roughness: 0.74, metalness: 0.41 }),
    metal: new SurfaceMaterial('metal', { color: '#292f2c', roughness: 0.56, metalness: 0.68 }),
    glass: new SurfaceMaterial('glass', { color: '#0f2229', roughness: 0.23, metalness: 0.55 }, { strength: 0.64 }),
    lav: new SurfaceMaterial('armor', { vertexColors: true, roughness: 0.83, metalness: 0.14 }),
    lavDark: new SurfaceMaterial('armor', { color: '#556347', roughness: 0.85, metalness: 0.16 }),
    tire: new SurfaceMaterial('rubber', { vertexColors: true, roughness: 0.98 }, { mapping: 'cylinder' }),
    hub: new SurfaceMaterial('metal', { vertexColors: true, roughness: 0.61, metalness: 0.3 }, { strength: 0.71 }),
    red: new MeshStandardMaterial({ color: '#6f2421', emissive: '#b3261a', emissiveIntensity: 0.35 }),
    green: new MeshStandardMaterial({ color: '#2c604a', emissive: '#26864f', emissiveIntensity: 0.35 }),
  }
  return {
    geometry,
    material,
    textures,
    dispose() {
      Object.values(geometry).forEach((g) => g.dispose())
      Object.values(material).forEach((m) => m.dispose())
      Object.values(textures).forEach((t) => t.dispose())
    },
  }
}
export type LandingModelResources = ReturnType<typeof createLandingModelResources>
