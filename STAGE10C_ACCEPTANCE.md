# Stage 10C acceptance — 2026-12-05

Stage 10C puts a shared dawn sky, sun direction and aerial perspective into the normal Ash Harbor viewer. The coastal water, quay basin, surf and creek use the existing water geometry and observation clocks. The reference is the installed viewer at Stage 10B commit `5e7dfc1`.

## Revisit in the viewer

| Area                | Existing camera                            | Observation time                                                                                                               |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Offshore            | **Wasp**                                   | T+0. Orbit low toward the sun from the ship's seaward side, then turn across the water to see the darker cross-lit response.   |
| Harbor              | **Harbor**, **Service courtyard**          | T+0 for the basin and T+52 for the repair bays and footings.                                                                   |
| Mainland            | **Radar Hill**, **Inspection bay**         | T+25 and T+58, respectively.                                                                                                   |
| Creek               | **West Bluff Creek**, **Beach inland**     | T+154 at the gauge. The paired upper and mouth views use manual positions from Beach inland.                                   |
| East shore and ramp | **Shore break**, **LAV east**, **LCAC 02** | T+154.25, 156, 158 and 159.5 for the swell and wash. T+171.4 for ramp transfer.                                                |
| West shore and ramp | **LCAC 01**, **LAV west**                  | T+155.5, 157, 158.8 and 160.6 for the west shoulder. T+163 for ramp transfer.                                                  |
| Egress              | **LAV west**, **LAV east**                 | T+197. Orbit or pan behind the lead vehicles. Seek to T+7200 and return to the same east road position to see retained traces. |
| Fuel control        | **Fuel shock**, **Fuel storage**           | T+92.95 for the near verge and T+104 for smoke above the compound.                                                             |
| Full operation      | **Guided view**                            | Start at T+0 and play at 1×. The guide hands off to the final ramp camera at T+173. The scripted endpoint is T+180.            |

Use **Observe s** and **Go** for each time. The comparison contract records the exact manual eye and target positions, including the low quay, shore, creek mouth and trace close-ups. [Comparison contract](stage10c-evidence/comparison-contract.json)

## Matched stills and lighting diagnostics

The 38 pairs use the same observation time, pause state, camera position, target, orientation, projection and 1280 × 720 render size. Stage 10B appears on the left. The six lighting diagnostics put the Stage 10B surfaces under the Stage 10C lighting in the center and the final surfaces on the right.

| Area     | Matched stills                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Offshore | [Wasp](stage10c-evidence/stills/wasp.jpg) · [Sunward](stage10c-evidence/stills/offshore-sunward.jpg) · [Horizon](stage10c-evidence/stills/offshore-horizon.jpg) · [Opposite angle](stage10c-evidence/stills/offshore-opposite.jpg)                                                                                                                                                                                                                                       |
| Harbor   | [Harbor](stage10c-evidence/stills/harbor.jpg) · [Low quay](stage10c-evidence/stills/quay-water.jpg) · [Courtyard](stage10c-evidence/stills/service-access.jpg) · [Workshop](stage10c-evidence/stills/service-low.jpg) · [Damaged harbor](stage10c-evidence/stills/quay-damage.jpg)                                                                                                                                                                                       |
| Mainland | [Overview](stage10c-evidence/stills/overview.jpg) · [Radar Hill](stage10c-evidence/stills/radar.jpg) · [Foothills](stage10c-evidence/stills/foothills.jpg) · [Inspection bay](stage10c-evidence/stills/bay.jpg)                                                                                                                                                                                                                                                          |
| Creek    | [Upper reach](stage10c-evidence/stills/upper.jpg) · [Gauge and crossing](stage10c-evidence/stills/creek-gauge.jpg) · [Outlet](stage10c-evidence/stills/outlet.jpg)                                                                                                                                                                                                                                                                                                       |
| Wash     | [Both approaches](stage10c-evidence/stills/landing-wide.jpg) · [East swell](stage10c-evidence/stills/east-swell.jpg) · [East crest](stage10c-evidence/stills/east-crest.jpg) · [East wash](stage10c-evidence/stills/east-wash.jpg) · [East retreat](stage10c-evidence/stills/east-retreat.jpg) · [West crest](stage10c-evidence/stills/west-crest.jpg) · [West wash](stage10c-evidence/stills/west-wash.jpg) · [West retreat](stage10c-evidence/stills/west-retreat.jpg) |
| Landings | [West ramp](stage10c-evidence/stills/west-transfer.jpg) · [East ramp](stage10c-evidence/stills/east-transfer.jpg) · [West egress](stage10c-evidence/stills/west-egress.jpg) · [East egress](stage10c-evidence/stills/east-egress.jpg) · [West traces](stage10c-evidence/stills/west-tracks.jpg) · [East traces](stage10c-evidence/stills/east-tracks.jpg) · [Late traces](stage10c-evidence/stills/late-tracks.jpg)                                                      |
| Control  | [Fuel shock](stage10c-evidence/stills/fuel-near.jpg) · [Smoke and fire](stage10c-evidence/stills/fuel-smoke.jpg) · [T+180](stage10c-evidence/stills/endpoint.jpg) · [T+7200](stage10c-evidence/stills/aftermath.jpg)                                                                                                                                                                                                                                                     |

Lighting-only comparison views cover the [offshore glint](stage10c-evidence/stills/lighting-offshore-sunward.jpg), [workshop](stage10c-evidence/stills/lighting-service-low.jpg), [gauge](stage10c-evidence/stills/lighting-creek-gauge.jpg), [east wash](stage10c-evidence/stills/lighting-east-wash.jpg), [ramp transfer](stage10c-evidence/stills/lighting-east-transfer.jpg) and [fuel smoke](stage10c-evidence/stills/lighting-fuel-smoke.jpg).

## Native playback

| Clip                                                                 | Observation window                |
| -------------------------------------------------------------------- | --------------------------------- |
| [Offshore opening](stage10c-evidence/offshore-paired.mp4)            | T+0–8, Wasp and the sea horizon   |
| [Harbor orbit](stage10c-evidence/harbor-orbit-paired.mp4)            | T+0–8, pointer orbit at the basin |
| [Creek flow](stage10c-evidence/creek-flow-paired.mp4)                | T+153–161, gauge and crossing     |
| [Shore to final unloading](stage10c-evidence/guide-shore-paired.mp4) | T+152–188, original guided cuts   |
| [West frontage](stage10c-evidence/west-frontage-paired.mp4)          | T+155–163, west wash cycle        |
| [West landing](stage10c-evidence/west-landing-paired.mp4)            | T+160–173, west ramp transfer     |

Native browser frames are paired by observation time at 30 fps. The paired panes differ by at most one 1× simulation tick, or 0.033 s. Both full guide runs reached T+190.03 at 1×, traversed all 11 cues, and retained browser focus. The final run logged 11,353 display frames in 191.11 s. The guide passed the fuel plume, shoreline and both east landing cuts and continued through the T+180 boundary.

In the moving comparison, the offshore horizon fades into the reflected sky as Wasp advances. The manual orbit keeps the quay contact at the wall. The creek's finer bands move downstream through the fixed shadows from the gauge and trees. At T+157 the west swell breaks in separate patches, reaches the toe at T+158.8 and returns seaward by T+160.6. The east film stays at the shoreline through the guide cut, and the ramp ribs, tires and longer fan shadows remain readable through the transfers. The smoke frames around the fuel compound preserve both the bright fire cores and the outlines of distant structures. [Frame timing and pair alignment](stage10c-evidence/media.json)

## Lighting, atmosphere and water

The sky disc, glow, directional light and water glint share the original horizontal bearing at the revised solar elevation. The final exposure was chosen from sunward, cross-lit and opposite views. Linear-light haze accumulates by distance and thins with elevation. Opaque ground, water, soft smoke and flame share the directional horizon color. The small effects use the scene fog.

| Setting             | Stage 10B                    | Stage 10C                    |
| ------------------- | ---------------------------- | ---------------------------- |
| Sun elevation       | 23.4°                        | 12.4°                        |
| Direct light        | `#ffd4a3` at 2.50            | `#ffd6a7` at 2.45            |
| Sky and ground fill | `#b1c8d3`, `#4b514a` at 1.25 | `#b6cee2`, `#777062` at 1.15 |
| Ambient fill        | `#91adb9` at 0.50            | `#a2b4c0` at 0.34            |
| Cross fill          | `#789aaa` at 0.48            | `#9bb5ca` at 0.27            |
| ACES exposure       | 1.12                         | 1.10                         |
| Scene fog           | `#344852`, 7.8–21 km         | `#5a6e7c`, 1.35–14.5 km      |

The same 1024² sun shadow target uses a tighter projection near the observer and snaps to texels in the light's plane. The closer scale resolves more of the ramp and wheel contact. The revised normal bias and a sub-meter paving darkening reach the workshop plinths. The workshop recesses retained detail under cool fill, while the courtyard shadows gained a longer, consistent direction. The light-only ramp and fuel views show that the existing vehicle finishes and bright effects retained their separation.

Open sea combines the authored broad harmonics with filtered smaller ripples. The shared sky reflection and narrower glint use the water normal and its view angle. The sheltered basin suppresses wave amplitude, smooths the highlight, and darkens water next to the existing quay edges. Creek ripples travel downstream along the fitted axis. Silt reads at the margins, the gauge still shadows the water, and the last 47 m blend to the coastal response. Fine wave and tread variation fade with the pixel footprint. Early footage showed straight offshore glint bands, which the revised broad-wave phase breaks up.

The east and west strips show a moving crest, broken foam, a thin wash and irregular, receding dampness. The west strip occupies the shoulder of the landing grade outside the craft sweep. Grain and moisture distinguish the exposed sand and road. A single batch scatters 52 small fitted pebbles outside the movement envelopes. Tire strips follow the leading axle in each group for up to 118 m. Each vertex carries its observation time. A 0.2 s reveal allowance keeps the marks behind the contacts through transitions. Packed road and loose sand use different trace tones. The low-camera review caught reversed strip winding, which was corrected before the final captures.

## Rendering cost

The two viewers used the same installed dependencies in headed Chrome 158 on Apple M4 Metal, with device pixel ratio 1, antialiasing and the existing percentage-filtered shadow path. Readiness alternated three fresh browser processes per side. First traversal measured the first settled visit to the same 38 positions. Warm frame intervals and GPU queries ran without still or clip recording.

| Metric                               | Stage 10B | Stage 10C |
| ------------------------------------ | --------: | --------: |
| Median ready                         |    4.62 s |    4.91 s |
| First traversal                      |   19.60 s |   19.58 s |
| Wasp warm frame P95                  |   16.8 ms |   17.0 ms |
| Courtyard warm frame P95             |   16.8 ms |   17.4 ms |
| Creek warm frame P95                 |   16.8 ms |   17.5 ms |
| East crest warm frame P95            |   16.8 ms |   17.4 ms |
| East transfer warm frame P95         |   16.8 ms |   17.6 ms |
| Fuel warm frame P95                  |   16.8 ms |   16.9 ms |
| Wasp whole-frame GPU median          |  4.907 ms |  5.991 ms |
| Low workshop whole-frame GPU median  |  6.272 ms |  6.466 ms |
| Creek gauge whole-frame GPU median   |  8.543 ms |  9.259 ms |
| East crest whole-frame GPU median    | 11.074 ms | 10.108 ms |
| East transfer whole-frame GPU median |  7.499 ms |  8.305 ms |
| Fuel whole-frame GPU median          |  9.598 ms | 10.725 ms |

The original timing poses used at most nine additional draws. The supplemental grazing quay view used 11 additional shadow submissions for 96 triangles. Peak submitted triangle growth was 2.17% in the wide landing view. The close fuel view lost eight shadow submissions after the focus adjustment. The viewer still uses one 1024² sun shadow target and the original light count. Sky reflection is evaluated in the surface shader. The final whole-frame GPU median increased by at most 1.127 ms across the nine measured views. The first measuring round exceeded the +2.5 ms budget at the creek and fuel. The repeat after the shadow adjustment includes a fresh reference measurement because GPU timings varied across runs.

Whole-frame timers use `EXT_disjoint_timer_query_webgl2`. The per-water-draw query samples are separate. On a tile renderer their sum can include query-induced work, so the matched whole-frame medians and warm frame intervals govern the timing comparison. [Per-view timings and rendering counts](stage10c-evidence/measurements.json)

## Terrain, contact and time preservation

The normal viewer matched 468 convoy wheel samples, 832 LAV wheel samples, 26 mounted ramps and 13 full runtime-state fingerprints from T+14 through T+7200. The 112 sampled creek sections agreed with the presented ground query within 0.0000061 m. The 1,838 creek perimeter probes and 8,400 landing support samples matched the reference. The five service footings and both gauge approach joints remain seated.

The original uploaded attributes and index buffers matched for 12 mounted geometries, including the mainland, coast, near and distant sea, creek, east wash meshes, exit roads and gauge supports. The creek adds a flow-axis shader attribute. Authoritative map and scenario bytes match the reference. All 51 events, 29 camera identities and frames, 11 guide cues and four Highlights were retained. [Geometry and mounted contacts](stage10c-evidence/measurements.json)

At pause, both seek directions, restart, and native 0.5×, 1× and 2× playback, the sampled surface clocks and trace visibility matched at the same observation time. At T+165 both paths are clean. At T+169 the west traces are visible. At T+176 both have begun at ground contact. At T+7200 both finite batches remain present. The visible trace reveal uses the same float precision as the uploaded birth times. [Trace and clock receipts](stage10c-evidence/measurements.json)

## Short viewport and graphics recovery

At 1024 × 430, keyboard selection and pointer orbit passed for both detail cameras. The paired paused short views have the same camera transform and projection. The native WebGL context-loss exercise paused the clock during fuel playback. The restored viewer kept the time, accepted the West Bluff Creek selection made during the loss, retained the scene owners and played on request. A plain Vite checkout played the detail views and both landings with optional review instrumentation absent. [Short courtyard](stage10c-evidence/stills/short-service-courtyard.jpg) · [Short creek](stage10c-evidence/stills/short-west-bluff-creek.jpg)

After priming, three repeated tour and restart cycles stabilized at 1,098 → 1,103 GPU geometries, nine textures and 521 linked programs. The five additional geometries are the west wave and damp strip, two trace ribbons and the pebble batch. Three post-restore tours stabilized at 1,068 geometries, nine textures and 517 programs. The finish arrays and sign texture account for 6.08 MiB of mipmapped texel data on each side. The 1024² shadow target accounts for an estimated 8 MiB of color and depth storage. Driver allocation and the default framebuffer are outside those estimates. [Resource and recovery receipts](stage10c-evidence/measurements.json)

## Vitest and fixtures

The committed-manifest reference run passed 825 of 831 tests. The Stage 10C run passed 830 of 836 with the same six historical manifest-hash failures, two each in Stage 6B, Stage 6C and Stage 7A. The old hashes are still asserted. The two Stage 7C fixture pins and all five new Stage 10C tests passed. A separate checkout with the previously accepted Stage 10A manifest bytes and the same installed Vitest runner passed all 836 tests. The workspace and both live viewers use the committed manifests from `5e7dfc1`.

## Type checks, lint and formatting

Both TypeScript projects passed with `--noEmit`. Oxlint, Oxfmt verification and Git whitespace checks passed. The ordinary viewer and test commands use the repository source directly. Raw captures and diagnostics are kept in ignored `stage10c-review.local/`.

## Coverage limits

The water uses directional sky reflection, which represents the sky and sun without reflected ship or quay geometry. The near- and distant-sea transitions were checked on the sampled viewing paths. The surf wash is a visual layer fitted to a fixed water level. The track treatment follows two leading axles and ends on the first part of each exit road. Graphics timings and visual inspection cover one headed browser and one GPU. The inherited favicon 404 and Three.js clock deprecation remain in both viewers.
