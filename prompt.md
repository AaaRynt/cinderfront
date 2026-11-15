# Stage 9D — Procedural Wasp and F-35B Geometry

Implement the next visual pass in Cinderfront. Use the Stage 9C material library and improve the actual shapes of the Wasp and the shared F-35B model. The opening should establish the ship and give the viewer a clear look at the first aircraft lifting from the deck. Use the existing dawn lighting and normal viewer.

## 1. Establish the reference

Use completed Stage 9C commit `600df5f` as the visual, simulation, and performance baseline. Read `AGENTS.md`, `ITERATION_PLAN.md`, `STAGE9A_ACCEPTANCE.md`, `STAGE9C_ACCEPTANCE.md`, the scenario timeline, and the Wasp and F-35B specs and reference images under `assets/vehicle/`. Confirm the two pinned Stage 7C fixture hashes and preserve their exact bytes and formatter exclusions.

Trace the mounted models through `WaspModel.tsx`, `F35BModel.tsx`, `modelGeometry.ts`, and `BattlefieldScene.tsx`. Find the live deck and landing gear supports, fan door and nozzle pivots, and the exhaust, downwash, and weapon anchors before changing geometry. Read the existing camera and observation cue code.

Before editing, capture the original guided opening from T+0 through at least T+22 at 1×. Freeze a small set of comparison shots with the same camera matrices, time, viewport, DPR, lighting, and render settings on both sides. Include the Wasp overview, a deck-height view of the parked aircraft and landing gear, each aircraft lifting, and a forward-flight view. Use these fixed shots to assess the model changes and the native 1× opening to assess the guided cut.

## 2. Refine the render geometry

Use the local Saltline reference at `assets/fps3ademo-saltline-main/`. Inspect `src/core/geometry.js` for bevels, spline tubes, and material-based mesh merging, and `src/world/backdrop/ships.js` for hull sections and the arrangement of structural parts. Cross-check the techniques in the [Meow Solo technical teardown](https://www.meowsolo.com/blog/saltline-threejs-fps-procedural-assets). The reference folder is Git-ignored. If it is absent in the checkout, use the [public reference repository](https://github.com/realskyrin/fps3ademo-saltline). Implement the shapes in Cinderfront using its own vehicle dimensions and references. Keep the reference outside application imports and runtime assets.

- **Wasp.** Refine the visible hull sections, the bow and stern transitions, and the forward starboard island. Give bridge glazing, mast supports, flight deck edges, elevator seams, and selected fittings enough geometry to catch light and read in the existing views. Preserve the established flight deck plane, elevator footprint, clear paths, hull dimensions, waterline, and wake. Keep details in aircraft movement areas flush or outside the swept envelope.
- **F-35B.** Use shaped cross sections and controlled hard edges for the nose, blended wing roots, intake lips and recesses, and canted twin tails. Give the opaque canopy, lift-fan bay and door, rear nozzle, and deployed gear readable depth at deck height. Share the improved geometry across both aircraft. Preserve scale, wheel supports, all animated pivots and transforms, and the position and direction of attached effects and weapon origins.
- Reuse Stage 9C surface families and texture arrays. Check that material mapping follows beveled, curved, and moving surfaces without stretching or sliding. Merge static parts by material where this improves the measured cost. Keep moving parts under their existing owners and reuse finite geometry and materials across playback, seeks, and restarts.

Follow the hard human-visibility constraint in `AGENTS.md`. Keep cockpit and bridge glazing opaque. Preserve the world clock, all 51 authored events, maps, routes, actor outcomes, and unrelated mounts and effects. Limit this stage to the two models and their opening presentation.

## 3. Show the first departure in the guide

Keep the Wasp establishing view at T+0. Use native playback to evaluate one lead-in cue using the existing `f35-01` preset, starting around T+3 for the authored T+5 launch. Choose the cue time from the real viewer. Give the viewer time to find the parked aircraft, see the fan door and lift, and judge separation from the deck at both standard and short viewport heights. Preserve the T+11 cut to `f35-02` and the T+13 launch, all later cues, all four Highlights, and all 27 manual presets and their framing. The new cue should use the existing guide and respect manual camera takeover.

## 4. Verify the mounted models and playback

- Deliver matched stills and the paired native 1× opening through both departures. Confirm that the hull, island, airframe, and lift sequence are identifiable at normal viewing distances. Use the close shots to check the details and surface mapping.
- Compare the actual mounted meshes and transforms for both aircraft while parked, opening the fan door, rotating the nozzle, lifting, retracting gear, and transitioning into flight. Verify the existing wheel-to-deck support relationship and unchanged physical anchors. Check the swept bounds of new details against the deck, elevators, island, adjacent aircraft, and their own moving assemblies. Confirm the exhaust, downwash, and weapon anchors through their live paths. Include the existing Wasp patrol clearance and aircraft motion checks.
- Exercise guided and manual Play, Pause, seek across the new cut in both directions, restart, and playback speed changes. Verify one camera request per crossing or seek destination, manual takeover, and unchanged guide requests from T+11 onward.
- Compare matched render submissions against `600df5f`, including shadow draws and triangles. Use Stage 9B's comparison ceilings as the starting budget for this geometry pass: +40 submitted draws, +10% submitted triangles, +6 shadow draws, +6,000 shadow triangles, and zero added lights per pose. Measure readiness and warmed playback separately and confirm stable allocations and resource ownership across repeated seeks, restarts, and camera switches.
- Run the existing aircraft, camera, preservation, and resource checks that cover the change. Add focused tests where existing coverage misses the new cue or moving geometry clearance. Preserve unrelated source checks and use precise historical source audit exceptions for deliberate model and cue changes. Run both TypeScript no-emit checks, lint, `pnpm test:run --maxWorkers=2`, and Git whitespace checks with the installed tools. Do not run build commands. Keep existing dependency and framework versions. Explain why any new dependency is necessary.

Record the fixed shots, paired opening, cue timing, measured clearances, render costs, and remaining limitations in `STAGE9D_ACCEPTANCE.md`. Update the iteration plan and changelog from verified results. Complete the stage when the improved shapes and both launches read in the live viewer and the preservation and cost checks pass.
