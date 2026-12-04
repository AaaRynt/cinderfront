# Stage 10B acceptance — 2026-12-04

**Complete.** The normal viewer shows the refinished convoy route, Radar Hill and creek, and a working courtyard with quarters, a washroom and a local utility pad. The two new Environment details cameras bring the preset total to 29. The physical comparison uses commit `bf72c8d`, whose Stage 10A acceptance describes the environment implementation.

## Revisit in the viewer

- Select **Service courtyard** under **Environment details**. Set **Observe s** to **52** and choose **Go** for the gate, mess, repair bays, quarters and utility pad.
- Select **West Bluff Creek** and go to **154**. Play at **1×** to watch the water, reeds and trees around the gauge crossing.
- Select **Fuel shock (T+92)** and go to **91**. Play at **1×** to see the near, middle and far verges deflect and recover. **Radar Hill** at **25** and **Inspection bay** at **58** show the ground and vehicle scale.
- Choose **Guided view** to follow the original observation sequence. Selecting either new preset keeps the current observation time. Keyboard selection and mouse orbit passed at 1024 × 430. [Courtyard at short height](stage10b-evidence/stills/short-service-courtyard.jpg) · [Creek at short height](stage10b-evidence/stills/short-west-bluff-creek.jpg)

## Matched viewer evidence

The 29 pairs use the same camera transform, time, 1280 × 720 viewport, lighting and exposure. Stage 10A is on the left. Camera and timing records accompany the images. [Reference views and budgets](stage10b-evidence/comparison-contract.json) · [Additional inspection views](stage10b-evidence/inspection-contract.json)

| Area             | Matched stills                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harbor           | [Harbor district](stage10b-evidence/stills/harbor.jpg) · [Apron](stage10b-evidence/stills/apron.jpg) · [Courtyard](stage10b-evidence/stills/service-access.jpg) · [Low workshop](stage10b-evidence/stills/service-low.jpg) · [Quarters and utilities](stage10b-evidence/stills/service-utilities.jpg) · [Alternate approach](stage10b-evidence/stills/courtyard.jpg) |
| Radar Hill       | [Normal view](stage10b-evidence/stills/radar.jpg) · [Foothills](stage10b-evidence/stills/foothills.jpg) · [Low slope](stage10b-evidence/stills/hill-low.jpg)                                                                                                                                                                                                         |
| Convoy           | [Junction](stage10b-evidence/stills/junction.jpg) · [Inspection bay](stage10b-evidence/stills/bay.jpg) · [Approach](stage10b-evidence/stills/approach.jpg) · [Dry-wash strike](stage10b-evidence/stills/bridge.jpg)                                                                                                                                                  |
| West Bluff Creek | [Planted bend and crossing](stage10b-evidence/stills/gauge.jpg) · [Upper reach](stage10b-evidence/stills/upper.jpg) · [Coastal outlet](stage10b-evidence/stills/outlet.jpg)                                                                                                                                                                                          |
| Storage district | [District](stage10b-evidence/stills/channel.jpg) · [Lined channel](stage10b-evidence/stills/lined-outfall.jpg) · [Intact rack](stage10b-evidence/stills/rack-intact.jpg) · [Collapsed rack](stage10b-evidence/stills/rack-damaged.jpg)                                                                                                                               |
| Fuel verge       | [Before](stage10b-evidence/stills/fuel-before.jpg) · [Near](stage10b-evidence/stills/fuel-near.jpg) · [Middle](stage10b-evidence/stills/fuel-middle.jpg) · [Far](stage10b-evidence/stills/fuel-far.jpg) · [Settled](stage10b-evidence/stills/fuel-settled.jpg) · [Low verge](stage10b-evidence/stills/verge.jpg)                                                     |
| Landing          | [East unloading](stage10b-evidence/stills/landing.jpg) · [T+180](stage10b-evidence/stills/endpoint.jpg) · [T+7200](stage10b-evidence/stills/aftermath.jpg)                                                                                                                                                                                                           |

The clips pair original viewport frames captured at native 1× and presented at 30 fps. Synchronized panes differ by at most 0.033 s.

- **Convoy** shows the maintained turnout, inspection bay and bridge strike in windows T+10–21, T+54–61 and T+122–129. [Convoy comparison](stage10b-evidence/convoy-paired.mp4)
- **Creek** runs from T+153 to T+158 at the gauge bend. [Creek comparison](stage10b-evidence/creek-paired.mp4)
- **Fuel** runs from T+91 to T+97 at verge height. [Fuel comparison](stage10b-evidence/fuel-paired.mp4)
- **Guide** runs from T+160 to T+169 and follows the original cut from Shore break to LAV deployment. [Guide comparison](stage10b-evidence/guide-paired.mp4) · [Clip timing](stage10b-evidence/media.json)

## Materials and service facilities

The shared color and relief arrays remain 128 × 128 per layer. A stable seed generates grain, cladding joins, fastener wear and exposed substrate. Metered coordinates use object axes and instance scale. Ground textures blend toward the steep-face projections, and the landscape and wear shaders retain the underlying roughness and normals. The finish preview exposed a repeated ground tile at distance. The final recipe puts broad color variation in world space and filters aggregate and fine relief based on screen footprint. The existing dawn exposure and lights stayed fixed.

| Finish                        | Authored scale and controls                                                                                                                                                                                                                                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Asphalt and shoulder          | 1.35 m asphalt tile and 1.8 m ballast tile. Shoulder width and offset come from the existing road shape. Seeded repairs occupy approximately 16 × 10 m cells. Wheel wear follows the travel bands, with reduced roughness where the track is polished.                                                                                  |
| Slabs                         | 2.6 m aggregate tile. Pours use 5.6 m rows and widths from 5.4 to 6.65 m. Offset rows, per-pour tints and local repairs break up the grid. The workshop threshold has an irregular exposed edge.                                                                                                                                        |
| Soil, outcrop and silt        | 3.2 m soil grain tile. Slope, world elevation and inclined beds govern exposed rock and dusty ledges. The existing creek alignment supplies wetness and bar masks. Fine sediment carries lower roughness and saline gravel lightens toward the outlet.                                                                                  |
| Structures and roadside props | Siding uses 8 × 9.6 m sheets and roofing uses 8.4 × 12 m sheets. Grooves and fastener points concentrate corrosion. Exposure is 0.43 on maintained cladding and 0.56 on maintained roofs. The roadside shelter uses an exposure of 1.0 and a 3.6 × 4.8 m tile. Bare steel, rubber and opaque glazing have their own reflectance ranges. |

The gate has recessed glazing, a supported canopy and a raised boom. The mess has a service entrance, louver and roof vents. The workshop has two service bays, lift rails, a tool bench, drums and a grated channel. Sills, gutters, downpipes, recessed openings and empty interiors read at the low camera. The two new footprints fit within the existing maintenance apron. The accommodation walls are 24 × 10 m at X −3068, Z 4467. Its mapped footprint spans X −3080.6 to −3055.4 and Z 4459.3 to 4472.9, including the porch and roof overhang. The 10 × 11 m utility pad at X −3049, Z 4462 spans X −3054 to −3044 and Z 4456.5 to 4467.5. It contains a tank, electrical cabinet and waste point. Painted foot routes connect the entries. Local drainage and downhill stains follow the workshop, drum rack and utility inlet. [Map authority](assets/map/map-spec.yaml) · [Map diagram](assets/map/map-layout.svg)

The route comparison shows the junction board, barriers and cabinet, the old bay's rolled drum rims and open tire beads, and the separate scoured wash. The lined industrial channel retains its original grade and gets localized outfall residue. The intact and collapsed rack views cover coated structure and damaged metal under the same exposure.

## Vegetation and mounted preservation

The 12 creek, hill and verge batches contain 852 plants and stones. Dry trees retain their accepted placement envelopes and use tapered trunks, connected forks and layered sprays. Riparian trees have taller crowns and narrower, tilted leaves. Local reed colonies alternate with gravel bars and leave a clear crossing approach. Simplified scrub branches and reed seedheads brought the outlet's triangle growth down from 10.78% in the review pass. Their meshes stay fixed as the camera moves.

Tree, grass, scrub and reed motion uses the existing absolute observation clock. Root vertices stay fixed, and ambient foliage follows the existing wind direction. The surface shader transforms visible normals with the bend, and tree and fuel shadow passes use the same vertex offset as their visible passes. The 78 fuel plants retain their authored arrival and recovery. The browser matched fuel poses at the same time through pause, backseek, restart, guided playback and 0.5×/1×/2× speed changes. Linked creek water, reeds and tree shadow clocks also matched through pause, seek, restart and native playback. Fuel deflection and wind clear the verge bounds and original route reservations.

The recorded terrain, bed, water, coast and crossing comparisons are exact against Stage 10A. The 112 mounted creek sections agree with the ground query within 0.0000060 m. The gauge approach joints and five service foundations passed mounted ray checks. At eight times from T+14 to T+7200, all 288 convoy wheel samples, 512 LAV wheel samples, 16 ramp transforms and all eight authoritative world-state hashes matched. The legacy 27 presets match at six times each. All 51 events, 11 guide cues, four Highlights and both Stage 7C fixture pins passed. The source audit pins the approved visual and map changes against the committed Stage 10A baseline. It also aligns six earlier Stage 10A source digests with the files in that commit. [Measured contacts and camera checks](stage10b-evidence/measurements.json)

## Rendering, recovery and checks

These readings use headed Chrome 158 on Apple M4 Metal, DPR 1, antialiasing and the original exposure. Both viewers use the installed workspace dependencies. Readiness alternated three fresh processes per side. First traversal records the settled first visit through the same 24 cameras. Warm windows ran independently of screenshot and clip capture.

| Metric                    | Stage 10A | Stage 10B |
| ------------------------- | --------: | --------: |
| Median readiness          |    4.49 s |    4.75 s |
| First traversal           |   12.74 s |   12.59 s |
| Courtyard warm frame P95  |   17.7 ms |   16.8 ms |
| Radar Hill warm frame P95 |   17.7 ms |   16.8 ms |
| Convoy warm frame P95     |   17.6 ms |   16.8 ms |
| Creek warm frame P95      |   17.7 ms |   17.6 ms |
| Fuel warm frame P95       |   17.6 ms |   17.6 ms |
| Unloading warm frame P95  |   17.6 ms |   17.7 ms |

Across the 29 pairs the maximum increases were 9 draws, 7.34% submitted triangles, 2 shadow draws, 8,488 shadow triangles and 0 lights. These met the frozen ceilings of 24 draws, 8% submitted triangles, eight shadow draws, 9,500 shadow triangles and zero lights. Three repeated tour and restart cycles stabilized at 1,088 to 1,097 GPU geometries, 9 to 9 GPU textures and 505 to 521 linked programs. The finish arrays and enamel atlas account for an estimated 4.08 to 6.08 MiB of mipmapped texel data. Driver allocation was outside this measurement. A native context loss during play paused the clock, retained the selected recovery view and the scene's CPU owners, and resumed on request. Three post-restore tours kept stable totals of 1,062 geometries, nine textures and 517 linked programs. A plain Vite viewer also played the three detail areas with the ignored reference and review files absent. [Per-view counts and recovery](stage10b-evidence/measurements.json)

The installed Vitest runner passed all 831 tests across 83 files in an isolated checkout using the reference manifests and `run --maxWorkers=2`. The live workspace already had edits to `package.json` and `pnpm-lock.yaml` at intake. Those edits cause six historical manifest hash checks to fail in the live tree. Both TypeScript no-emit checks, lint, formatting and Git whitespace checks passed in the workspace. The measurements cover one browser and GPU, plus the 1024 × 430 input check. The candidate and reference report the inherited favicon 404 and Three.js clock deprecation.
