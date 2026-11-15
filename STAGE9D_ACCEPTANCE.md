# Stage 9D acceptance — 2026-11-16

**Complete.** The opening establishes Wasp and cuts to F-35B 01 at T+3 for the first departure. The two aircraft share a shaped airframe with recessed intakes, a working fan bay, and the original wheel supports. The carrier has a flared hull, recessed stern, beveled deck edges and an angled starboard island.

[Paired native 1× opening](stage9d-evidence/guided-opening-paired.mp4) · [Frozen comparison contract](stage9d-evidence/comparison-contract.json) · [Measurements and media hashes](stage9d-evidence/measurements.json)

## Opening and fixed shots

The reference is a clean local development viewer archived from `600df5f`. The reference opening and all 14 reference stills were captured before model edits. Eleven still pairs use a 1280 × 720 viewport and three use 1024 × 430. Both viewers used headed Chrome 157 on Apple M4 Metal, DPR 1, antialiasing, the original shadows and the same ACES exposure. Every fixed pair matches observation time, camera position, target, quaternion, FOV and projection matrix. In the first-aircraft fixed pairs both viewers use the existing manual preset, which compares the geometry independently of the new guided cut.

| Subject                                      | Paired native stills                                                                                                                                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Wasp and its hull transitions                | [Opening, T+0](stage9d-evidence/stills/wasp-opening.png) · [Bow](stage9d-evidence/stills/bow-close.png) · [Stern and port elevator](stage9d-evidence/stills/stern-close.png)                                                                           |
| Island and mast                              | [Island close, T+0](stage9d-evidence/stills/island-close.png)                                                                                                                                                                                          |
| Parked F-35B, gear and intakes               | [Deck height, T+2.5](stage9d-evidence/stills/parked-deck-height.png) · [Standard preset, T+4](stage9d-evidence/stills/first-ready.png)                                                                                                                 |
| Fan bay, nozzle and both vertical departures | [Fan close, T+6.8](stage9d-evidence/stills/first-fan.png) · [First lift, T+8.35](stage9d-evidence/stills/first-lift.png) · [Second lift, T+16.35](stage9d-evidence/stills/second-lift.png)                                                             |
| Transition and forward flight                | [Folding gear, T+20.9](stage9d-evidence/stills/gear-fold.png) · [Forward flight, T+19.9](stage9d-evidence/stills/forward-flight.png)                                                                                                                   |
| Short viewport                               | [First aircraft parked](stage9d-evidence/stills/short-ready.png) · [First lift](stage9d-evidence/stills/short-lift.png) · [Second lift](stage9d-evidence/stills/short-second.png) · [Guided first lift](stage9d-evidence/stills/short-guided-lift.png) |

The 22.5-second comparison runs from paused T+0 through both departures and the first Radar Hill cut. Each side played at native 1× through the sequence. The 30 fps export pairs frames by recorded mission tick and checks the visible clock and event text. The presets are also checked in the windows where the guides use the same camera. The maximum timing difference between source frames on the two sides is 33.3 ms. Each frame is within 33.3 ms of the output time. The paired media is local under the existing PNG and MP4 ignore rules. Raw captures and logs are in `stage9d-review.local/`.

## Guided lead-in

Native playback trials used T+2.5, T+3 and T+3.5 in the reference viewer at both viewport sizes. The trials inserted a temporary cue in browser memory and used the same camera and playback controls. T+3 leaves three seconds for the ship and nearly two seconds to locate the aircraft before the T+5 preparation event. Lift begins at T+7, after the door and nozzle have deployed. In continuous 1× playback, the new request landed on the first eligible tick at T+3.033. The second aircraft request stayed at T+11.033 for the T+13 launch, and the Radar Hill request stayed at T+21.5.

The native candidate checks held the aircraft envelope around y=337–483 in the standard viewport and y=203–279 at 1024 × 430. The short timeline starts at y=316. The separation from the deck reads in both views. Blade and hub detail resolves in the close shots, while the wider shots emphasize the opening door, aircraft attitude and exhaust.

Native tests exercised Play, Pause, speeds of 0.5×, 1× and 2×, and forward and backward seeks across T+3. Each crossing or seek to a different cue issued one request. Seeking within a cue issued zero. Guided restart requested Wasp and paused at T+0. Manual selection and a real orbit both took over through the new cut. A manual restart kept its selected preset. At all nine later cue boundaries the same 1× request, time and destination matched the reference, and all four Highlights opened the same paused manual views.

## Geometry and clearance

Twelve measured hull stations define the flare and bilge between the original bow and stern extents. The deck lip transitions underneath the original 13.175 m support plane and 31.8 m flight-deck width. Both elevator tops retain their complete original footprints and 12.97 m local elevation. The stern gate sits inside a real opening. The starboard island has raked bridge walls with opaque wraparound windows, stepped volumes, and a braced mast. The ship retains its 253.2 m hull length and 8.2 m draft. The original wake geometry and its animation match the reference.

The F-35B has a chined nose, lofted wing roots, beveled intake lips and capped recesses, sloped opaque canopy and canted tails. The fan well has a recessed liner, one shared rotor and a shaped door under their existing pivots. The nozzle has an open throat and a ringed petal shell on its original axis. The improved gear uses linked struts and hubs around the original three tire meshes. Wingspan measured 10.7 m and length measured 15.6 m with the nozzle undeflected.

The shapes use Cinderfront's vehicle specs and three-view references. Saltline informed the sectioned hull, beveled solids and grouping of static parts. The new parts merge by finish within their existing rigid assemblies. Stage 9C's local meter-scale paint, metal, glazing and deck finishes follow the curves and moving pivots. Both fighters use one set of geometries and materials for their finished parts. [Meow Solo technical teardown](https://www.meowsolo.com/blog/saltline-threejs-fps-procedural-assets)

| Tested clearance                                          |  Minimum |
| --------------------------------------------------------- | -------: |
| Rotor to fan wall, conservative radial bound              |  20.9 mm |
| Rotor to fan floor                                        |   120 mm |
| Rotor to the door and its ribs through full travel        |  22.0 mm |
| Nozzle lateral sweep to the tailplane                     |  10.0 mm |
| Gear hardware above the corresponding tire's lowest point |  32.6 mm |
| Between separate folding gear assemblies                  |  2.058 m |
| Swept solid airframe and doors above the deck             |  0.492 m |
| Aircraft to island, elevator and deck-edge fittings       |  3.788 m |
| Between both aircraft envelopes                           | 61.642 m |

The ship clearances use conservative render-mesh bounds at 751 fixed-step opening samples. The folding gear uses 119 deployment samples. The fan and nozzle bounds cover their full rotations analytically. The inherited parked tire bottoms penetrate the sculpted deck plane by approximately 0.10–0.42 m over the sampled roll and pitch. Every original tire vertex and its transformed support relationship match the baseline exactly. The sampled new gear hardware stays above the lowest support on each wheel. The 1,441-sample Wasp patrol check passed with 1,695.6 m coast clearance, 698.3 m map-edge clearance and 5,733.3 m separation from the other ships.

## Render and resource measurements

The Stage 9B ceilings were +40 submitted draws, +10% triangles, +6 shadow draws, +6,000 shadow triangles and zero added lights per pose. All 14 poses are under those ceilings. Draws fell by 17–57, submitted triangles increased at most 2.42%, and shadow draws fell by 5–11. The largest shadow triangle increase was 2,037. The light count matches in every pair. Draw and triangle totals include shadow submissions.

| Paired pose            | Draws before → after | Triangles before → after | Shadow draws before → after | Shadow triangles before → after |
| ---------------------- | -------------------: | -----------------------: | --------------------------: | ------------------------------: |
| Opening, T+0           |             151 → 94 |        248,440 → 254,459 |                     24 → 13 |                     688 → 2,725 |
| Deck height, T+2.5     |            321 → 284 |        264,412 → 269,559 |                     24 → 13 |                     688 → 2,725 |
| First lift, T+8.35     |        2,288 → 2,255 |        723,699 → 728,588 |                     24 → 13 |                     688 → 2,725 |
| Second lift, T+16.35   |        1,983 → 1,949 |        643,836 → 647,995 |                      14 → 8 |                     380 → 1,811 |
| Forward flight, T+19.9 |              55 → 38 |        244,780 → 246,212 |                      10 → 5 |                       308 → 914 |

Three fresh Chrome profiles per version on running development servers reached median ready time at 4.09 → 4.21 s. Median first draw was 3.19 → 3.25 s. All starts completed nine graphics preparation jobs and reached paused T+0. The separate warmed 1× windows used manual F-35B 01 from T+3–11 and the shared guide from T+11–22.5. Both windows held 16.7 ms median and 16.8 ms P95 display intervals with zero long tasks on both versions. Display sample counts were 483 and 690 per viewer.

Wasp uses 11 render meshes where the reference used 33. Each F-35B uses 21 where the reference used 33. Owners stayed stable through five warm cycles with restart, manual playback, guided changes, short and long seeks and camera switches. At the shared paused T+8.35 checkpoint, GPU geometries held at 1,144 → 1,155, and both sides held nine textures and 415 programs. WebGL context recovery at T+8.617 retained the paused F-35B 01 shot and the same owners after all nine graphics jobs.

## Preservation and checks

Fifty-seven mounted samples from T+0 to T+7,200 match the derived world, Wasp and aircraft poses, full deck and elevator support boundaries, wheel buffers and transforms, door and nozzle pivots, fan motion, exhaust and downwash transforms and directions, and the mounted guided-bomb paths. The audit checks each of the nine lower-bay weapon origins at release and the corresponding flight directions. Unrelated geometry and authored lights match. The scenario, maps, 51 events, fixed-step clock, 27 camera presets and framing, and all four Highlights match the reference. The Stage 7C audits still use their existing historical sources for the two model paths. The new cue check compares the exact source to Stage 9C after accounting for the inserted cue and the updated opening description.

Both Stage 7C fixtures retain their pinned bytes and exact formatter exclusions. The 226 focused model, camera and preservation tests, seven guide tests and standalone Wasp patrol check passed. The complete `pnpm test:run --maxWorkers=2` suite passed with **819 tests across 81 files**. Both TypeScript no-emit checks, lint and Git whitespace checks passed. Validation used the installed development viewer and dependencies. The same setup resource 404 and Three.js Clock warning appeared in both browser runs.

Stage 7D retains its separate dated partial acceptance. [Stage 7D follow-up](STAGE7D_ACCEPTANCE.md#stage-7d-follow-up--2026-11-06)
