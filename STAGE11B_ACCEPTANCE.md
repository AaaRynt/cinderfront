# Stage 11B — Procedural Ambience and Vehicle Audio

The Ash Harbor viewer starts silent. Select **Sound off** in the header to enable sound, then play the observation. The same master volume controls the sea, machinery and existing blasts. The recordings use native 1× playback with the master at 72%.

## Recordings

| Recording                                                               | Native view and observation window                                                                               |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| [Audition reel](stage11b-evidence/audition-reel.mp4)                    | Labeled excerpts from the opening, harbor orbit, convoy, creek, surf, ramps, fuel cascade and late aftermath     |
| [Offshore opening](stage11b-evidence/offshore-opening.mp4)              | Wasp and the two F-35B follow cameras in the original guide, T+0–21.5                                            |
| [Harbor and creek](stage11b-evidence/harbor-and-creek.mp4)              | Harbor orbit and service courtyard cut, T+25–40. West Bluff Creek crossing and pullback toward the road, T+45–58 |
| [Convoy movement and hold](stage11b-evidence/inspection-bay-convoy.mp4) | Inspection bay pass, T+51–64.5. Acceleration on the inland route, T+74–84. The held lead vehicle, T+180–185      |
| [Both surf breaks](stage11b-evidence/both-surf-breaks.mp4)              | West break from an adjusted Beachhead camera, T+142–153. East pocket and frontage from Shore break, T+149–160    |
| [West landing](stage11b-evidence/west-landing.mp4)                      | West LCAC approach and ramp, lead west LAV transfer and remaining unloading, T+145–181                           |
| [East landing](stage11b-evidence/east-landing.mp4)                      | East LCAC approach and ramp, lead east LAV transfer and remaining unloading, T+152–188                           |
| [Matched blasts](stage11b-evidence/matched-blasts.mp4)                  | Fuel cascade at 100 m and 1,000 m, T+91.2–98.4 and T+91.2–99. Dense ammunition window, T+115.2–140               |
| [Quiet aftermath](stage11b-evidence/quiet-aftermath.mp4)                | Local fuel-compound crackle and inland wind at T+7200–7205                                                       |

The native master output was tapped after the compressor, peak guard and master gain at 48 kHz stereo. The selected picture frames were within 11 ms of the target recording timestamps. The exports preserve relative levels with brief edge fades at the edited boundaries. The recording receipt includes the actual camera poses, cuts and decoded audio peaks. [Media receipt](stage11b-evidence/media.json)

## Geography and machinery

| Source              | Position, state and listening range                                                                                                                                                                                                                                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offshore and harbor | The mainland outline and existing water-region masks shape the diffuse stereo sea. Above dry land the coastal fringe falls away within about 920 m. Two local groups follow the mapped breakwaters, piers and jetties with a 1,450 m cutoff. The warehouses, courtyard and electrical service building reduce water and wind at low elevations.                        |
| Surf and creek      | West break, east pocket and east frontage use the mounted swell, crest, wash and retreat phase at the local front. The close break layers fade by 265 m. West Bluff Creek follows the rendered channel elevation from head to mouth with a 165 m cutoff.                                                                                                               |
| Wind and fire       | Wind follows elevation, the Radar Hill ridge, inland exposure and harbor shelter. Fuel crackle uses the mounted escalation and pool-fire sites and their ignition envelopes. The settled fuel mix retains a quieter local crackle. Other local fire layers use the reached impact fires, warehouse, ship, ammunition and wreck states. The fire cutoffs are 185–225 m. |
| Wasp and F-35Bs     | The low ship layer follows Wasp and its wake strength with a 1,750 m cutoff. Both aircraft have lift-fan and exhaust layers at the resolved aircraft poses. Door, downwash, nozzle, heat haze and speed govern the blend. The aircraft layers fall away within 1,800 m.                                                                                                |
| Convoy and LAVs     | The six support vehicles and eight LAVs share diesel and rolling buffers. Speed and signed acceleration set load, rate and rolling level, with a lighter LAV profile. The rolling sound fades at a stop. Actual tire supports blend deck and ramp steel into ground texture under one identity per LAV. The vehicle cutoff is 380 m.                                   |
| Both LCACs          | The fan and cushion use craft speed, fan power and land contact within 930 m. A separate bow source follows the moving ramp tip within 180 m. A brief contact accent uses the existing ramp-ready time and grounded craft state.                                                                                                                                       |

The northern harbor water target moved from pan +0.40 to +0.52 during the orbit. Its gain fell from 0.087 to 0.013 at the courtyard, and the recorded mix fell from −39.8 to −53.5 dBFS RMS. Creek target gain fell from 0.227 at the crossing to 0.009 toward the road. The creek segment's mix fell by 3.9 dB overall and by 12.7 dB with a 1.7 kHz high-pass measurement. The west and east surf targets reached foam peaks at T+142.200 and T+157.200, with the crest and retreat driven by the same phase as the picture.

The two aircraft reached peak lift-fan gain during their separate lifts. In a continuous Wasp camera take they were last selected at T+15.933 and T+23.500. The lead support vehicle panned from −0.83 to +0.52 past Inspection bay, with the tire layer at zero at its hold. On the inland acceleration take its diesel rate rose from 1.25 to 1.31 and settled at 1.25. The backing convoy also gained load during reverse acceleration. The LCAC ramp contact accents peaked at T+158.900 west and T+165.300 east. The lead LAVs mixed steel and ground at T+167.133 and T+173.133. Each kept the diesel source that started at departure through the whole deck-to-ground take. [Layer targets and native levels](stage11b-evidence/mix.json)

## Matched blast mix

The reference takes use Stage 11A commit `cf4c5ba` in the same browser with the same 72% master and camera geometry. Attack RMS covers 8,192 stereo sample frames from the scheduled start. The continuous bus was captured separately before dynamics and scaled to the master setting for the comparison. Template alignment compares the recorded attack samples across the two mixes.

| Case                       | Direct arrival T+ | Distinct attacks, both runs | Attack RMS reference / candidate | Peak reference / candidate |
| -------------------------- | ----------------: | --------------------------: | -------------------------------: | -------------------------: |
| Fuel at 100 m              |          92.292 s |                           3 |             −17.28 / −17.26 dBFS |         −9.79 / −9.75 dBFS |
| Fuel at 1,000 m            |          94.915 s |                           3 |             −30.12 / −29.57 dBFS |       −19.51 / −19.34 dBFS |
| Ammunition main at 520.6 m |         133.518 s |                          16 |             −27.72 / −27.15 dBFS |       −14.78 / −14.09 dBFS |

The paired runs delivered the same identities, arrival times, panning and cutoff. The three aligned attacks had zero sample lag at 48 kHz, with correlation from 0.951 to 0.999. Their attack RMS exceeded the continuous stem by about 13–32 dB. The isolated fuel stereo checks retained the expected left and right emphasis. The loudest measured digital peak was −9.75 dBFS and zero samples clipped. [Wave crossings, PCM levels and alignment](stage11b-evidence/mix.json)

## Playback, phase and ownership

The soundscape samples the cached resolved world at up to 18 Hz from the camera used for blast arrivals. Gain, cutoff, pan and source rate ease on the audio clock. A camera cut reuses voices that are still nearby and fades source changes over roughly 78 ms. Pause, seek, mute and graphics loss clear the loop presentation promptly. Highlights use the same paused path.

On a cold start or a resume after clearing, each voice starts at a reproducible offset from its identity, observation time and target rate. The sample advances on the audio clock while the voice is active. Speed changes at 0.5×, 1× and 2× affect how quickly the scene passes through motion phases. The audio rate at any matched state is set by its motion. Variable-rate or free-running loops can reach a different sample phase after continuous playback than after a seek to the same time. At the matched Inspection bay sample, a pause and seek followed by playback at all three speeds started the same buffer identities, offsets and rates.

The native guide ran uninterrupted from T+0 to T+190.033 with all 11 cues and 31 distinct blast arrivals. The 8,232 m armor wave arrived at T+182.033 after the scripted endpoint. The transport checks exercised on-the-fly cuts and speeds, pause with a pending arrival, forward and backward seeks, repeated restarts, four quiet Highlights, keyboard controls, zero volume, mute, injected activation failure and retry, and native browser suspension. Native WebGL loss closed out the active loops. Recovery kept the selected camera and paused observation clock, then resumed in the same audio context.

Sound activation retains 12 original blast buffers and 17 shared loop buffers, including stereo sea and wind, totaling 14,967,360 bytes of float PCM. The blast mixer keeps its four reserved voices. The loop mixer caps environment voices at five, with up to two fires, and machinery at six. It retains at most eleven short release graphs across both groups. The guide reached ten active and six releasing voices, with up to 22 live continuous source nodes and 90 nodes in the combined graph. The pause recording fell below −120 dBFS at the master within 51 ms. Repeated cycles returned to the four shared routing nodes, and teardown released the buffers, graph nodes and transport subscriptions and closed the context. [Transport and resource checks](stage11b-evidence/verification.json)

## Preservation and validation

Stage 11A commit `cf4c5ba` is the reference for the native browser comparisons. The map, scenario, Stage 7C construction and presentation fixtures and committed dependency manifests matched byte for byte. The 29 serialized world checkpoints, 29 camera options and their sampled framing, 51 authored events, 11 guide cues and four Highlights matched. Across 17 matched camera poses, draw, triangle and shadow submissions matched. The central scene rectangle differed by at most one channel level across 18 pixels. The ordinary viewer passed activation and playback in a copy containing only the tracked project and Stage 11B source. [Browser comparisons and file digests](stage11b-evidence/verification.json) · [Comparison contract](stage11b-evidence/comparison-contract.json)

Muted readiness used three alternating fresh Chrome 159 processes per side at 1,280 × 720, DPR 1 and ANGLE Metal on Apple M4. Warm playback trials ran with screen and PCM recording disabled. During Wasp playback the median gesture-to-first-loop schedule was 420 ms. The browser reported 5.33 ms of base latency and 24 ms of device output latency.

| Measure                     | Stage 11A sound off | Stage 11B sound off | Stage 11B sound on |
| --------------------------- | ------------------: | ------------------: | -----------------: |
| Median viewer readiness     |             5.175 s |             5.325 s |                    |
| Warm P95, dense ammunition  |             17.2 ms |             16.8 ms |            17.6 ms |
| Warm P95, fuel cascade      |             17.2 ms |             16.8 ms |            17.6 ms |
| Warm P95, six convoy trucks |             16.8 ms |             16.8 ms |            17.7 ms |
| Warm P95, east LAV transfer |             16.8 ms |             16.8 ms |            17.6 ms |

The warm median was 16.7 ms. One reference interval exceeded 50 ms in the dense window. Both candidate modes recorded zero intervals over 50 ms. [Readiness and playback measurements](stage11b-evidence/verification.json)

Both TypeScript no-emit checks, lint, formatting and Git whitespace checks passed. The full `pnpm test:run --maxWorkers=2` run passed 859 tests. The 846-pass reference and the candidate reproduced the same six historical manifest-hash failures from Stage 6B, Stage 6C and Stage 7A. All 92 focused tests passed, including audio, runtime, camera, readiness and both Stage 7C pins. The checks used development servers and no build commands.

## Scope of listening checks

Verification used post-master PCM, the continuous stem, per-source phase receipts, and decoded media peak checks. Listening by ear and physical speaker latency remain unverified. The continuous layers use distance, exposure and stereo direction for the diorama. Architectural reflections and detailed occlusion are outside the audio model.
