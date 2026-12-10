# Stage 10D — Facility Boundaries, Entrances, and Coastal Remnants

Stage 10D is mounted in the normal viewer. The comparison uses Stage 10C commit `8389209` at the same observation times, camera transforms, field of view, projection and dawn exposure. [Placement overview](stage10d-evidence/placements.jpg) · [Comparison contract](stage10d-evidence/comparison-contract.json) · [Measurements](stage10d-evidence/measurements.json)

## Mounted sites and openings

The harbor road runs through the marked yard entrance beside the original gate office and raised boom. Short masonry returns, mesh, bollards and a signed threshold distinguish the public approach from the service apron. The existing workshop, mess, quarters, utility pad and drain keep their connections. The waste containers sit by the western return behind the workshop. [Harbor](stage10d-evidence/stills/harbor.jpg) · [Service courtyard](stage10d-evidence/stills/courtyard.jpg) · [Yard entrance](stage10d-evidence/stills/harbor-gate.jpg) · [Inside the yard](stage10d-evidence/stills/courtyard-inside.jpg)

The Radar Hill gate sits directly on Ridge Access Road. Its gravel shoulder walk meets the stair pad on the uphill side. The compact cabin has a fitted plinth, braced supports, steel steps, a guarded landing, opaque glazing and a roof. An adjacent supply box connects to the plinth. The cabin stands below the radar skyline and clears the established T+25 sightline. [Radar Hill](stage10d-evidence/stills/radar.jpg) · [Lower entry view](stage10d-evidence/stills/radar-entry.jpg) · [Cabin and stair](stage10d-evidence/stills/radar-entry-close.jpg) · [Feeder](stage10d-evidence/stills/radar-feeder.jpg)

Fuel storage has a tall painted-steel road portal with an overhead enamel plate. Ammunition access has low concrete shoulders and a side-mounted plate with a different silhouette. Static leaves sit parallel to the boundaries on their shoulders. The fence bays step with the terrain and use braces near openings, paired galvanized rows in storage and a single row on Radar Hill. The fuel rows are 12 m apart and the ammunition rows 18 m apart. Shared wire infill fades as the pattern becomes too fine to resolve. [Fuel road portal](stage10d-evidence/stills/fuel-main-gate.jpg) · [Fuel road junction](stage10d-evidence/stills/fuel-fork.jpg) · [Ammunition road entrance](stage10d-evidence/stills/ammo-gate.jpg) · [Rail siding](stage10d-evidence/stills/ammo-rail.jpg)

Widths are measured along the fence between the inside faces of the footings. The centerline check compares the nominal map anchor to the actual route crossing before projecting a separate gap into each row. Mounted support rays sampled the center and four lateral points at each of three stations through all 22 gaps, including both harbor entrances. The 44 gate footings were checked against the actual apron, hardstands and terrain. Both radar walk corners nearest the road overlap the mounted road ribbon. [Mounted measurements](stage10d-evidence/measurements.json)

| Boundary   | Mapped opening          | Authored width | Mounted clear width per row | Centerline offset |
| ---------- | ----------------------- | -------------: | --------------------------: | ----------------: |
| Fuel       | Harbor Industrial Link  |           16 m |                        16 m |            0.36 m |
| Fuel       | Ammunition Access Road  |           14 m |                        14 m |            0.00 m |
| Fuel       | Ridge Access Road       |           12 m |                        12 m |            0.00 m |
| Fuel       | Eastern Trunk Road      |           18 m |                        18 m |            0.43 m |
| Fuel       | Product pipeline        |           22 m |                     23.85 m |            0.49 m |
| Fuel       | Buried firewater return |            8 m |                         8 m |            0.54 m |
| Fuel       | Industrial power feeder |            8 m |                         8 m |            0.43 m |
| Ammunition | Ammunition Access Road  |           14 m |                        14 m |            0.43 m |
| Ammunition | Loading siding          |           12 m |                     16.80 m |            0.00 m |
| Radar Hill | Ridge Access Road       |           12 m |                        12 m |            0.28 m |
| Radar Hill | Radar power feeder      |            8 m |                         8 m |            0.20 m |

The crossing angle requires a 23.85 m gap for the mounted 18 m product-rack corridor and a 16.80 m gap for the mounted 7 m rail bed. The existing return is buried in the map authority and is represented at the surface by its opening and marker. The harbor additions use 9.4 m for the existing 6.2 m service track and 3.1 m for the 2.2 m walk. The two permanent map additions are `harbor_service_entry_boundary` and `radar_access_observation_cabin`. [Product rack](stage10d-evidence/stills/fuel-pipe-rack.jpg) · [Return marker](stage10d-evidence/stills/fuel-firewater.jpg) · [Power feeder](stage10d-evidence/stills/fuel-feeder.jpg) · [Map authority](assets/map/map-spec.yaml) · [Map diagram](assets/map/map-layout.svg)

## Flags and coastal landmarks

The Defender courtyard flag uses two opposing ivory chevrons on green. The Attacker flag uses an orange double chevron and gold border on blue, attached at the existing Wasp starboard yardarm at local `[13.7, 40.45, -18.45]` m. Both shader designs are editable in the scene source. The fixed hoist and bounded waves share the observation clock and prevailing wind with the visible and depth passes. On Wasp, the wind transforms into the moving ship frame and the halyard keeps the fly on the starboard side. Sampled first-lift cloth points stayed at least 48.4 m from either F-35B center. The front, back and dawn-lit views show both designs and retain the original deck and aircraft framing. [Flag designs](src/scene/world/stage10d/flagCloth.ts) · [Defender front](stage10d-evidence/stills/defender-flag-front.jpg) · [Defender back](stage10d-evidence/stills/defender-flag-back.jpg) · [Wasp forward view](stage10d-evidence/stills/wasp-flag.jpg) · [Wasp reverse view](stage10d-evidence/stills/wasp-flag-reverse.jpg)

After priming both mounted materials, the visible and depth passes shared the same uploaded clock at T+6 after pause, backward and forward seeks, and restart. Native playback from T+5.2 reached the same T+6 pose, cloth sample points and camera at 0.5×, 1× and 2×. Both 11-second native gust windows give the hoist and free edge time to read. [Clock and attachment samples](stage10d-evidence/measurements.json) · [Courtyard gust](stage10d-evidence/flag-gust-paired.mp4) · [Wasp mast gust](stage10d-evidence/wasp-mast-gust-paired.mp4)

Both coastal sites replace the old slabs and barrier runs with uneven concrete fragments, partially buried rusted crosses, and feathered sand deposits around contact edges. The full shore, ramp, transfer, exit and final-hold reservations were checked against the individual prop bounds and the preserved track ribbons. Across 4,992 mounted prop vertices, the closest clearance beyond a movement reservation was 473.39 m, the closest to the LCAC foam envelope was 504.34 m, and the closest to the mapped shoreline was 111.69 m. The close views show the burial and fracture profiles. The wide shore and elevated views show where the two sites sit in the existing terrain. [West from shore](stage10d-evidence/stills/remnant-west-shore.jpg) · [West overhead](stage10d-evidence/stills/remnant-west-high.jpg) · [West close](stage10d-evidence/stills/remnant-west-close.jpg) · [East from shore](stage10d-evidence/stills/remnant-east-shore.jpg) · [East overhead](stage10d-evidence/stills/remnant-east-high.jpg) · [East close](stage10d-evidence/stills/remnant-east-close.jpg)

## Revisit and native playback

Use the existing camera selector, enter the observation time in seconds, and select **Seek observation time**. The 46 fixed pairs use Stage 10C on the left, Stage 10D on the right, and the same 1280 × 720 viewer area per side. The contract gives world-space `eye` and `aim` coordinates for manual views and ship-local coordinates for the mast views. Use Guided view for the Wasp opening and the shore-to-unloading cuts. [Exact times and camera coordinates](stage10d-evidence/comparison-contract.json)

| Native 1× window                                                   | Time      | Camera and action                                             |
| ------------------------------------------------------------------ | --------- | ------------------------------------------------------------- |
| [Wasp opening](stage10d-evidence/opening-paired.mp4)               | T+0–10    | Wasp to F-35B 01 at T+3, with the first lift                  |
| [Wasp mast gust](stage10d-evidence/wasp-mast-gust-paired.mp4)      | T+0–11    | Manual starboard mast view, in the moving ship frame at entry |
| [Defender flag gust](stage10d-evidence/flag-gust-paired.mp4)       | T+48–59   | Manual broadside view of the harbor pole                      |
| [Radar Hill orbit](stage10d-evidence/radar-orbit-paired.mp4)       | T+24–32   | Manual pointer drag from the lower entry view                 |
| [Fuel cascade](stage10d-evidence/fuel-paired.mp4)                  | T+90–99   | Fuel shock and near-verge response                            |
| [Ammunition sequence](stage10d-evidence/ammunition-paired.mp4)     | T+128–137 | Ammunition preset across the T+132 event                      |
| [Shore to unloading](stage10d-evidence/shore-unloading-paired.mp4) | T+152–188 | Shore break to LAV 02 at T+164, then LCAC 02 at T+173         |

Fuel and ammunition each have a matched preset view before and after their established event windows. [Fuel T+77](stage10d-evidence/stills/fuel-before.jpg) · [Fuel T+104](stage10d-evidence/stills/fuel-smoke.jpg) · [Ammunition T+112](stage10d-evidence/stills/ammo-before.jpg) · [Ammunition T+136](stage10d-evidence/stills/ammo-after.jpg)

The landing pairs cover both transfers and exits, the scripted endpoint, and the late wheel traces. The 30 fps exports pair native frames by observation timestamp. The largest offset between the two sides was one output frame. [West ramp](stage10d-evidence/stills/west-transfer.jpg) · [East ramp](stage10d-evidence/stills/east-transfer.jpg) · [West exit](stage10d-evidence/stills/west-egress.jpg) · [East exit](stage10d-evidence/stills/east-egress.jpg) · [T+180](stage10d-evidence/stills/endpoint.jpg) · [Late tracks at T+7200](stage10d-evidence/stills/late-tracks.jpg) · [Clip timings](stage10d-evidence/media.json)

## Preservation and rendering

The map comparison removes only the two authored additions before checking the remaining bytes against `8389209`. The scene source audit accepts exact reviewed hashes for the five mounts that changed and continues to audit all other historical sources. Both pinned Stage 7C fixtures retain their reference bytes. The prescribed 51 events, 29 preset identities and framing, 11 guide cues and four Highlights retain their historical checks. [Stage 10D map review](src/test/stage10dMapReview.ts) · [Reviewed scene sources](src/test/stage10dReviewedSources.ts)

Mounted results match at 16 checkpoints from T+6 through T+7200. The comparison includes 576 convoy wheel samples, 1,024 LAV wheel samples, 32 ramp world matrices, each full runtime world hash, and the road, bridge and landing support readings. The 112 sampled creek sections and 12 sets of mounted geometry buffers also match. The native T+92 sequence retains its light, smoke, debris and verge response. The sampled grass, scrub and tree shaders shared their wind and blast values with their depth passes at front arrival, during native playback and after recovery. The ordinary viewer passed preset, seek and playback checks in a copy of the app without the local review directory. [Preservation and context data](stage10d-evidence/measurements.json)

The scenery is visual and static except for flag cloth. Gates, signs, footings and remnants use shared buffers and materials. Fine wire stops submitting after its 460 m world-space fade ends. The small signs and road paint have view-scaled distance limits, and local entrance fixtures stop casting as their shadows become too small to resolve. The original dawn lights and shadow target are shared by the new scenery. [Frozen rendering budget](stage10d-evidence/comparison-contract.json)

Timing ran separately from the frame recording in headed Chrome 158 on Apple M4 with WebGL via ANGLE Metal, device pixel ratio 1 and antialiasing enabled. Median readiness over three alternating fresh-process pairs was 5.34 s on Stage 10C and 5.42 s on Stage 10D. First traversal of the same 46 camera poses took 23.69 s and 23.72 s. The initial budget was fixed before authoring from the Stage 10C viewer and its first 45-pose traversal.

| Matched sample              | Submitted draws, 10C → 10D | Submitted triangles, 10C → 10D | Shadow draws, 10C → 10D |
| --------------------------- | -------------------------: | -----------------------------: | ----------------------: |
| Wasp                        |                    94 → 97 |              259,288 → 260,100 |                 13 → 14 |
| Service courtyard           |                    56 → 71 |              264,945 → 268,731 |                 15 → 20 |
| Radar Hill preset           |                  265 → 274 |              476,353 → 476,545 |                 77 → 80 |
| Radar Hill lower entry      |                   97 → 117 |              377,491 → 379,053 |                  3 → 12 |
| Fuel shock                  |                  607 → 616 |              520,902 → 538,592 |                 70 → 74 |
| Ammunition before the event |                  428 → 443 |              526,028 → 543,252 |               191 → 199 |
| East ramp transfer          |                  253 → 252 |              458,407 → 457,651 |                 48 → 48 |

| Measure                                             | Largest Stage 10D result |    Frozen ceiling |
| --------------------------------------------------- | -----------------------: | ----------------: |
| Readiness growth against the fresh 4.93 s reference |                   0.49 s |            1.40 s |
| Traversal growth on the same 46 poses               |                   0.03 s |            3.30 s |
| Warm frame interval P95                             |                  17.6 ms |           20.0 ms |
| Added draws in preset views                         |                       15 |                22 |
| Added draws in manual views                         |                       20 |                28 |
| Triangle growth                                     |                    4.77% |             8.00% |
| Added shadow draws                                  |                        9 |                16 |
| Added shadow triangles                              |                    2,184 |             9,000 |
| Additional texture and shadow maps                  |        1 texture, 0 maps | 1 texture, 0 maps |

All six warm playback windows had a 16.7 ms median and zero intervals above 50 ms. The one added texture is the shared 512 × 256 enamel atlas, about 0.667 MiB as RGBA8 with mipmaps. The wire and flags use shader patterns. Three full camera tours after restart held at 1,112 geometries, 10 textures and 559 programs. Native WebGL loss at T+93.367 paused playback, retained the time, and restored the West Bluff Creek view selected while graphics were unavailable. Playback resumed on command and three more tours stayed at 1,087 geometries, 10 textures and 555 programs with the same mounted owners.

The measurements record render submissions and frame intervals on one browser and GPU. Fine distant detail fades or drops under its draw limit. The utility penetration markers and parked gate leaves are scenery, and all new glazing is opaque.

## Repository checks

Both TypeScript `--noEmit` projects, lint, formatting and Git whitespace passed. The focused facility, dawn and environment checks passed all 14 tests. The full command was `pnpm test:run --maxWorkers=2`, using Node 26.13.0, pnpm 11.10.0 and Vitest 4.1.12 on both sides. The dependency manifests and both pinned Stage 7C fixtures matched their committed reference hashes. Validation used development servers and no build commands.

| Full-suite run         | Passing tests | Inherited failures |
| ---------------------- | ------------: | -----------------: |
| Stage 10C at `8389209` |           830 |                  6 |
| Stage 10D              |           835 |                  6 |

The same two historical manifest-hash assertions failed in each of the Stage 6B, Stage 6C and Stage 7A preservation suites. Their expected and actual `package.json` and `pnpm-lock.yaml` digests matched across the two full runs. The five additional Stage 10D tests passed. [Exact comparison and fixture hashes](stage10d-evidence/measurements.json)
