import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { beforeTerrainAndServiceAdditions } from './stage10aTerrainReview'
import { STAGE10B_REVIEWED_SOURCES } from './stage10bReviewedSources'
import { beforeStage10cSource } from './stage10cReviewedSources'

export const STAGE7C_SOURCE_CHANGES: Readonly<Record<string, string>> = {
  'src/main.tsx': 'mount the lightweight bootstrap shell before deferred scene/simulation imports; retain StrictMode and the existing root',
  'src/scene/world/stage2/terrainGeometry.ts': 'share identical ordered grid/vertex/orientation kernels between synchronous factories and bounded cooperative preparation; preserve all attributes and bounds',
  'src/scene/world/landing/landingTerrain.ts': 'prepare private exact mainland/support/coast resources with cancellation and atomic publication; gate browser consumers and reuse the completed geometry directly',
  'src/scene/world/landing/landingSupportIndex.ts': 'share exact triangle constants and candidate insertion kernels with bounded units; retain ordering, tolerances and all sampler arithmetic',
  'src/scene/world/landscape/landscapeReservations.ts': 'cooperatively prepare the same finite 721 focused reservation samples in original order without ticking or deriving a complete world',
  'src/scene/world/landscape/treeLayout.ts': 'prepare the identical default seeded tree layout with finite reuse and cancellation-safe temporary geometry ownership; retain custom-seed behavior',
  'src/scene/world/stage2/Stage2Meshes.tsx': 'borrow finite fully prepared authored ground meshes only for all matching inputs; keep uncached factories and component-owned disposal for other inputs',
  'src/scene/world/stage2/TerrainAndWater.tsx': 'mount completed CPU-owned terrain/coast directly without duplicate full geometry or stale component disposal; retain ordinary synchronous factory ownership',
  'src/scene/readiness/readinessStore.ts': 'name the existing graphics preparation phase plainly while preserving readiness states, gating, generation and retry behavior',
  'src/scene/readiness/preparation.ts': 'name graphics progress without changing the nine jobs, 12-second cooperative budget, cancellation, disposal or completion rules',
  'src/scene/readiness/SceneReadiness.tsx': 'name the graphics handoff after CPU-complete scene mounting; retain context loss/restoration, latest camera/time and no autoplay',
  'src/ui/SimulationHud.tsx': 'show actual graphics completion as an accessible progress bar instead of implementation counters; retain the complete ready-state DOM and controls',
  'src/test/stage7bSourceAudit.ts': 'chain exact Stage7C path exceptions to fixed completed Stage7B bytes, preserving all older exception sets and every unrelated live source check',
}

// These viewer paths now read cues and handle user input. Use the Stage 8D
// bytes for their historical hash, with the existing camera ID projection below.
const stage9aViewerChanges: Readonly<Record<string, string>> = {
  'src/App.tsx': 'read the clock for guided camera cuts and route explicit highlight previews through playback controls',
  'src/scene/camera/CameraRig.tsx': 'leave the guide on actual orbit, pan or zoom input and retain existing framing',
  'src/scene/camera/cameraStore.ts': 'hold the active cue and issue requests only for cuts or explicit camera actions',
}
const stage9bVehicleChanges: Readonly<Record<string, string>> = {
  'src/scene/vehicles/LandingModels.tsx': 'mount the revised shared presentation meshes under the existing landing and wheel transforms',
  'src/scene/vehicles/landingModelResources.ts': 'own the revised geometry and flush finish textures alongside the exact support geometry',
}
const stage9cMaterialChanges: Readonly<Record<string, string>> = {
  'src/scene/effects/Stage3BattleEffects.tsx': 'assign the shared charred finish to the existing harbor debris and Talwar damage meshes',
  'src/scene/effects/stage3/sharedResources.ts': 'use shared steel and charred finishes for fixed equipment and persistent debris',
  'src/scene/effects/stage4a/sharedResources.ts': 'finish existing failed tank, pipe and rack surfaces with the charred recipe',
  'src/scene/installations/RadarInstallations.tsx': 'finish radar and gun equipment, their concrete bases and wreck variants',
  'src/scene/vehicles/Btr80Model.tsx': 'finish the intact armor, opaque optics, wheels and disabled material variants',
  'src/scene/vehicles/F35BModel.tsx': 'finish airframe coatings, opaque glazing, wheels and exposed metal',
  'src/scene/vehicles/PantsirModel.tsx': 'finish armor, radar, wheels, opaque glazing and charred material variants',
  'src/scene/vehicles/Su30MkkGeometry.ts': 'finish the intact and scorched aircraft palettes, opaque canopy and engine metal',
  'src/scene/vehicles/SupportVehicleGeometry.ts': 'finish the four support roles with paint, rubber, fabric and equipment metal',
  'src/scene/vehicles/T72BModel.tsx': 'finish turret and hull plates, tracks, wheels and wreck surfaces',
  'src/scene/vehicles/WaspModel.tsx': 'finish the existing flight deck, marine hull, island plating and opaque windows',
  'src/scene/vehicles/landingModelResources.ts': 'layer metered finishes over the existing Stage 9B textures and materials',
  'src/scene/vehicles/navalModelShared.ts': 'share the marine, deck, glazing and metal finishes between Talwar and Molniya',
  'src/scene/world/stage2/Stage2Structures.tsx': 'select the original doors and tank wall meshes for roll-up and numbered finishes',
  'src/scene/world/stage2/environment/EnvironmentPrimitives.tsx': 'finish the mounted pipes, utilities, fences, foundations and equipment',
  'src/scene/world/stage2/stage2Materials.ts': 'set finish recipes for existing district shells, roofs, tank walls, piers and metalwork',
  'src/scene/world/stage4c/ServiceEquipment.tsx': 'finish the existing steel, timber, concrete, reel, hose and pipe batches',
  'src/scene/world/stage4c/weathering.ts': 'retire the two previous weathering shaders after migrating all surface assignments',
  'src/scene/world/stage8a/RoadsideDetail.tsx': 'finish the shelter, drums, tires and remnants without replacing the sign atlas or plant shaders',
}
// Height interpolation, ground finishes, and their historical assertions are
// the only remaining Stage 9D sources superseded by the terrain review.
// The digests pin the Stage 10A sources committed in bf72c8d. Further edits
// fall back to the live historical audit unless independently reviewed.
const stage10aReviewedSources: Readonly<Record<string, string>> = {
  'src/scene/world/stage2/terrainModel.ts': '19bf7a5d91474a893b21efd21bfebb4e9fdbcac843e01ca66e6ff30e1bba0e8f',
  'src/scene/world/landscape/landscapeMaterial.ts': 'eff28974eb4855c2ae124b5fbce34b5b22c217fed22b690bad26ffbb5cfc56b4',
  'src/scene/world/landscape/roadShoulder.ts': 'ac8e1c89a85567f70c919150eac508756bb445f330ea20c86c3ae5592291e48a',
  'src/scene/world/landing/landingTerrain.test.ts': 'c2cf2dc2e4e012b0bfe48b159beb810ad45f8b2471ea1064e4cbbec09408225d',
  'src/scene/world/landscape/landscape.test.ts': '3f4abb22b52d63a0cab4ace103601823ac8fd3952e96666c330849a62e2a3864',
  'src/scene/world/stage2/terrainModel.test.ts': '962a1bd60af5ab28bdbee9c9df854749aa395ce4db8a6413bceb951c98a0cce0',
  'src/simulation/landingReferences.test.ts': '726bbd29254b6acf21e387375a226c8c71105ca3e0df5173f7dcb4b576defb7f',
  'src/simulation/stage5aPreservation.test.ts': '71883ce4a1281f71ffa6151a5a419807a4a6507a2660bd3fa2681f2d7c8b88fd',
  'src/simulation/stage5bPreservation.test.ts': '291832f4c52f2e74dbace4c6de8c3b2cfe3e5d7692388fff0763c92d927daf4d',
  'src/simulation/stage5cPreservation.test.ts': '04c5674d15ac0bd17b57717ae81b5af1474a3b1b88cb2625948ce810c7578699',
  'src/simulation/stage6aPreservation.test.ts': '45ad3743810710b27e1ec0ba2126cc5cabfd915861df79a53db8feff1f47367a',
  'src/simulation/stage6bPreservation.test.ts': '05d88a98ea576a589bed2895768154b3ce44c5afa69a76cb63e71759de11e19d',
  'src/simulation/stage7bPreservation.test.ts': 'e1d0edf2583aa8baae3c95079af3524fa8af569c994f67269c7da4ef918e4f1f',
}
const bytes = new Map<string, Buffer>()

function sourceAt(revision: string, path: string): Buffer {
  const key = `${revision}:${path}`
  let source = bytes.get(key)
  if (!source) {
    source = execFileSync('git', ['show', key], { maxBuffer: 32 * 1024 * 1024 })
    bytes.set(key, source)
  }
  return source
}

function beforeStage10bSource(path: string): Buffer {
  const source = beforeStage10cSource(path)
  const approved = STAGE10B_REVIEWED_SOURCES[path]
  if (approved && createHash('sha256').update(source).digest('hex') === approved) return sourceAt('bf72c8d', path)
  return source
}

export function stage7cHistoricalSource(path: string): Buffer {
  if (Object.hasOwn(stage9bVehicleChanges, path)) return sourceAt('b7ad822', path)
  if (Object.hasOwn(stage9cMaterialChanges, path)) return sourceAt('516d6e5', path)
  const viewerReference = Object.hasOwn(stage9aViewerChanges, path) ? sourceAt('94df448', path) : undefined
  if (path === 'src/scene/world/WorldShell.tsx') {
    // Stage 8B replaces the Stage 8A mount with the local presentation group.
    return Buffer.from(sourceAt('516d6e5', path).toString('utf8').replace("import { LocalEnvironmentMotion } from './stage8b/LocalEnvironmentMotion'\n", '').replace('        <LocalEnvironmentMotion />\n', ''))
  }
  if (path === 'src/scene/effects/stage4a/Stage4AFuelDisaster.tsx') {
    // Stage 8C shares the two live front constants with the plants.
    return Buffer.from(readFileSync(path, 'utf8').replace("import { FUEL_SHOCK_DURATION_SECONDS, FUEL_SHOCK_MAX_RADIUS_M } from '../stage3/effectMath.ts'\n", '').replace('durationSeconds={FUEL_SHOCK_DURATION_SECONDS} maximumRadiusM={FUEL_SHOCK_MAX_RADIUS_M}', 'durationSeconds={1.8} maximumRadiusM={620}'))
  }
  // Stage 8D adds three fixed detail choices ahead of the existing framing.
  if (path === 'src/scene/camera/cameraStore.ts' && viewerReference) {
    return Buffer.from(viewerReference.toString('utf8').replace("import type { EnvironmentDetailPreset } from './environmentDetails'\n\n", '').replace('  | EnvironmentDetailPreset\n', ''))
  }
  if (path === 'src/scene/camera/cameraFraming.ts') {
    return Buffer.from(
      readFileSync(path, 'utf8')
        .replace("import { ENVIRONMENT_DETAILS } from './environmentDetails'\n\n", '')
        .replace(
          `  if (preset in ENVIRONMENT_DETAILS) {
    const detail = ENVIRONMENT_DETAILS[preset as keyof typeof ENVIRONMENT_DETAILS]
    const target = new Vector3(...detail.target)
    const position = new Vector3(...detail.position).sub(target).multiplyScalar(viewportScale).add(target)
    return { position, target, anchor: target.clone(), yaw: 0, scale: viewportScale, fov, follows: true }
  }
`,
          '',
        ),
    )
  }
  if (path === 'src/App.test.tsx') {
    return Buffer.from(
      beforeStage10bSource(path)
        .toString('utf8')
        .replace("screen.getByText('Cinderfront')", "screen.getByText('Cinderfront / Stage 6C')")
        .replace('retains all 24 existing cameras and groups the three environment detail views', 'retains all 22 existing cameras and adds two LAV group presets')
        .replace("    const environment = cameras.getByRole('group', { name: 'Environment details' })\n", '')
        .replace('        .filter((option) => option.parentElement !== environment)\n', '')
        .replace(
          `    expect(
      within(environment)
        .getAllByRole('option')
        .map((option) => [option.getAttribute('value'), option.textContent]),
    ).toEqual([
      ['inspection-bay', 'Inspection bay'],
      ['shore-break', 'Shore break'],
      ['fuel-shock', 'Fuel shock (T+92)'],
    ])
`,
          '',
        ),
    )
  }
  if (viewerReference) return viewerReference
  if (Object.hasOwn(STAGE7C_SOURCE_CHANGES, path)) return sourceAt('9c0208b', path)
  if (path === 'assets/map/map-spec.yaml' || path === 'assets/map/map-layout.svg') return Buffer.from(beforeTerrainAndServiceAdditions(path, readFileSync(path, 'utf8')))
  if (path === 'src/scene/world/stage2/ConvoyCorridor.tsx') return Buffer.from(readFileSync(path, 'utf8').replace('materials.dryWash', 'materials.gravel'))
  if (path === 'src/scene/world/stage2/IndustrialDistrict.tsx') return Buffer.from(beforeStage10bSource(path).toString('utf8').replace('materials.linedRunoff', 'materials.gravel'))
  const live = beforeStage10bSource(path)
  const reviewed = stage10aReviewedSources[path]
  if (reviewed && createHash('sha256').update(live).digest('hex') === reviewed) return sourceAt('9f62001', path)
  return live
}
export const stage7cAuditedSourceHash = (path: string) => createHash('sha256').update(stage7cHistoricalSource(path)).digest('hex')
