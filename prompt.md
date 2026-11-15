# Stage 9C — Vehicle, Building, and Facility Texture Upgrade

Work in the existing Cinderfront repository. Implement a comprehensive texture and material pass across the vehicles, buildings, and fixed facilities visible during the Ash Harbor operation. Make painted steel, rubber, concrete, cladding, and other surfaces distinguishable in the existing dawn light and at the distances used in the viewer. Integrate the finishes into the live scene and verify them in normal playback.

## 1. Establish the baseline and inventory the live scene

Use completed Stage 9B commit `516d6e5` as the visual and simulation reference. Read `AGENTS.md`, `ITERATION_PLAN.md`, the authoritative scenario and map files under `assets/`, `STAGE9A_ACCEPTANCE.md`, `STAGE9B_ACCEPTANCE.md`, and the relevant vehicle references. Confirm both Stage 7C fixture hashes and preserve their exact bytes and formatter exclusions.

Trace the materials that are actually mounted. Start with `src/scene/vehicles/`, `src/scene/installations/RadarInstallations.tsx`, and the harbor, industrial, and radar-hill environments under `src/scene/world/`. Review `landingSurfaceFinish.ts`, `stage2Materials.ts`, and `stage4c/weathering.ts` for existing generation and sharing patterns. Inventory each active vehicle family and each major building or facility surface, including intact and damaged variants where both appear. Record the material assignment and a camera or observation time that can verify each group.

Capture the baseline before editing. Use identical observation times, camera transforms and projections, lighting, viewport, DPR, and quality for paired screenshots. Cover the offshore opening, Radar Hill, inspection bay and convoy, fuel storage and ammunition facilities, and LCAC/LAV unloading. Include representative intact and aftermath views, and use close inspections to judge details that are too fine for the guided views.

## 2. Study the material reference

Read the local Saltline reference at `assets/fps3ademo-saltline-main/`. Start with `docs/DEVELOPMENT.md` for the module map, then cross-check the material system against the [Meow Solo technical teardown](https://www.meowsolo.com/blog/saltline-threejs-fps-procedural-assets). The modules were reconstructed from the published bundle. The local directory is Git-ignored. Use the [public reference repository](https://github.com/realskyrin/fps3ademo-saltline) if it is absent from the checkout.

- `src/render/materials/surface-shaders.js` defines seeded, repeatable surface patterns. Study how seams, paint loss, exposed substrate, and streaks drive several material channels from shared masks.
- `src/render/materials/materials.js` generates and caches texture sets per material family. It derives normals from the height field, packs ambient occlusion, roughness, and metalness together, and reuses paint textures across tints.
- `src/render/materials/catalog.js` adds broad surface variation to the standard lighting model and shows both UV and triplanar mapping. `src/render/materials/textures.js` draws markings and signs with Canvas 2D.

Adapt the techniques in Cinderfront's own code using its dimensions, materials, markings, and art direction. Use the reference modules to understand the algorithms. Keep them outside the app's imports and runtime assets.

## 3. Build and apply reusable procedural materials

Author editable material recipes in source code or text data so Cinderfront can regenerate all new surface textures locally. Use local reference images to guide color, scale, construction, and wear. Start with shared recipes for painted steel, concrete, and one vehicle surface, verify them in the live scene, then extend them across the inventory. Generate textures once per family and resolution where practical. Choose CPU-generated textures, GPU baking, or shader evaluation based on measured startup cost, memory, and frame time. Reuse existing material and resource owners where they fit.

- **Vehicles.** Cover the active aircraft, ships, landing craft, ground combat vehicles, air-defense vehicles, and support convoy. Distinguish flight deck and ramp traction, marine hull paint, aircraft coatings and opaque glazing, armored panels, rubber tires and skirts, and exposed metal where visible. Place wear where it has a cause, such as ramp traffic, panel seams, leading edges, fasteners, and the hull waterline. Preserve the visual distinction between intact vehicles and wrecks.
- **Buildings.** Cover the visible warehouses, industrial sheds, inspection buildings, bunkers, and ammunition structures. Use distinct finishes for painted or galvanized cladding, roofing, concrete, doors, and frames. Let corrugation, panel laps, drainage paths, and splash staining follow the construction.
- **Fixed facilities.** Cover fuel tanks, pipework and supports, radar and air-defense emplacements, dock and service infrastructure, and their integral platforms. Make tank seams, pipe joints, coated and bare steel, and weathered concrete read at their actual scale. Check how these finishes appear through the existing damage and aftermath effects.

Use broad color variation to break up large surfaces, medium-scale structure for features such as seams and stains, and fine normal or bump detail for surface grain. Where it helps, derive multiple channels from the same mask. A chip in painted steel can reveal primer or bare metal, change the local normal, and alter roughness and metalness at the same location. Use Canvas or generated decal atlases for markings that need to stay legible. Keep painted markings in the material or flush with the surface.

Choose texture scale in meters. Use stable mesh-local mapping for moving parts, explicit UVs where direction matters, and planar or triplanar projection where it suits a large fixed surface. Review seams, tiling, mip filtering, and distant shimmer in motion. Share common textures across assets and use tint masks or per-instance parameters for variation. Set color space correctly for base color and non-color maps. Budget texture size, generation time, and GPU memory. Keep generated resources stable across seek, restart, and camera changes. Release temporary render targets if using GPU baking.

## 4. Preserve the operation

Follow the human-visibility constraint in `AGENTS.md`, including sealed hatches and opaque glazing. Keep this pass in the materials and their mapping, including render-only UVs or attributes where needed. Preserve model proportions, silhouettes, mounting and animation ownership, moving parts, and contact and support surfaces. Keep weapon and effect anchors, damage transitions, authored lighting and effects, all 51 events, the fixed-step clock, outcomes, routes, and map and scenario data. Preserve all 27 manual camera presets and their framing, the existing guide cues, and all four Highlights.

## 5. Verify and document the upgrade

- Compare the baseline and upgraded scene at the recorded poses. Check that different surface types read at normal viewing distance under the existing dawn lighting. Use close views to inspect texture scale, continuity across adjoining parts, legibility of markings, and agreement between visible wear and its surface relief and gloss. Play representative sequences at 1× and check for sliding textures, flicker, and changes at intact-to-damaged transitions.
- Measure readiness and startup, GPU texture count and estimated texture memory, and frame pacing in matched scenes, including a busy facility and unloading. Record submitted draws and triangles, including the shadow pass, and investigate increases beyond what the material pass needs. Confirm that resource counts stabilize after warmup and repeated playback, seek, restart, and camera changes.
- Run the existing material, model, support, world, and preservation checks that cover the touched paths, both TypeScript no-emit checks, `pnpm lint`, `pnpm test:run --maxWorkers=2`, and `git diff --check`. Preserve historical fixtures and use the existing source audit pattern for narrowly scoped presentation changes. Use the installed development viewer and browser. Do not run build commands. Keep existing dependency and framework versions. Explain why any new dependency is necessary.

Record the coverage inventory, the techniques applied, matched screenshots and playback evidence, performance measurements, and any remaining visual limitations in `STAGE9C_ACCEPTANCE.md`. Update the iteration plan and changelog from the verified results. Close Stage 9C when the upgraded materials are visible in all three asset groups in the live viewer and the preservation and resource checks pass.
