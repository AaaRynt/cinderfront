# Stage 12A — Observation Map and Event Navigation

**Map & events** opens an optional panel in the Ash Harbor viewer. The map shows the current scene and requests existing cameras at the live observation time. The event list shows all 51 authored entries and pauses at the exact time of a preview. The current event in the timeline opens its row without seeking.

[Native walkthrough](stage12a-evidence/walkthrough.mp4) · [Desktop map](stage12a-evidence/desktop-map.png) · [Paused fuel preview](stage12a-evidence/fuel-preview.png) · [Historical fuel pin](stage12a-evidence/historical-fuel-pin.png) · [Short viewport](stage12a-evidence/short-viewport.png) · [Narrow touch view](stage12a-evidence/touch-map.png) · [Late aftermath](stage12a-evidence/aftermath-map.png)

## Revisit the walkthrough

1. In the ready viewer choose **Support convoy**, enter `51.2` in the observation time field, and press **Go**. Turn sound on at 72%, then press **Play**. Open **Map & events** and select **Inspection bay** while the clock is running.
2. Open **Events**, enter `fuel cascade`, and select **Central fuel-storage cascade**. The clock stops at T+92. Choose **Show on map** to see the central bund, then press **Play** and watch through T+94.5. The wave reaches this camera at about T+93.
3. Return to **Events** and search `ammunition`. Preview **Primary ammunition bunker detonates** at T+132. Play past T+134, then select **Ammunition compound cook-off begins** to go back to T+116. On the map, the cook-off has a region outline.
4. Search `west lav` and preview west unloading at T+160. Search `east lav` and preview east unloading at T+166. Search `scripted phase complete` and preview T+180 to retain the east LAV camera. **Show on map** reports that this event has no single map position.
5. Return to **Events**, clear the search, select **Guided view**, then press **Play** to continue into aftermath. The clip follows the east LCAC cue to T+185.5. The scripted list remains complete as the observation clock advances.

The 19.1-second walkthrough was recorded from the native 1× viewer at 1280 × 720 with the master volume at 72%. The receipt records each action's observation time, active preset, and position in the exported clip. [Media and action timestamps](stage12a-evidence/media.json)

## Map and event coverage

The chart uses the technical map's frame at `100 80 1400 1000`, with north up, east right and ten metres per unit on both axes. Its base uses the authoritative coastline and the existing harbor works, districts, roads, creek channel and both LCAC approach curves. Across all four viewports, the ten destination buttons aligned with the projected map positions within 0.011 CSS pixels. Both landing approach gates matched the authored coordinates.

The ten destinations cover Offshore, Harbor, Service courtyard, Radar Hill, Fuel storage, Ammunition, Inspection bay, West Bluff Creek, and both landing areas. The **Destinations** disclosure provides the same actions in text. Each place uses an existing manual preset and leaves the observation clock, speed and playback state in place.

Wasp and Molniya follow their mounted poses. The support marker is centred on the six trucks. Each LCAC marker labels the aboard and transferring counts. An ashore marker appears at the mean position of that group's detached LAVs. The live key keeps the actor labels readable when symbols are close. Molniya's marker reported **Outside map** at T+268.9 and **Departed** at T+7200. Mounted land and water positions from 13 native checkpoints matched their map projections. [Projection and mounted-marker receipts](stage12a-evidence/verification.json)

The event list keeps the order and IDs from `SIMULATION_EVENTS` and uses the same labels as the HUD. Thirty-eight events have a historical point and ten have a named region. Three entries have no unique map position. Where appropriate, the list uses the existing camera even when a point is unavailable. The event locations use authored places, mounted poses at the event time, or the existing effect origins. The selected event stays separate from the live actor overlay. Reached and upcoming states follow the active clock, including backward seeks and restart.

## Controls and sound

The desktop panel leaves the scene visible to its left. The short and narrow layouts keep the panel's scrolling surface clear of the header and timeline. Keyboard focus returns to the opening control on dismissal. Opening from the timeline clears the search, reveals the current event and focuses its row. Playback leaves the search, selected entry and scroll position with the spectator. Pointer and touch scrolling inside the panel leave the orbit alone. Scene drag and the Arrow and Space transport shortcuts still work outside the panel.

The native checks used desktop 1280 × 720, short 1024 × 430, and 390 × 770 and 320 × 650 touch layouts. The map and event actions remain disabled during graphics preparation and context loss. WebGL restoration kept the selected preset and paused clock. Six repeated open, close, seek and restart cycles kept the same renderer and audio context. The measured simulation, readiness and imperative camera subscriptions were stable. The closed panel left no DOM or profiler updates, and audio returned to four routing nodes with the same 29 buffers. [Native controls and ownership](stage12a-evidence/verification.json)

Both the reference and the candidate's open-map guide reached T+190 at 1× with the same 11 cues and 31 distinct blast arrivals. Both runs peaked at ten active loops and six fading voices. The master samples were silent from 200 to 550 ms after the fuel preview. Seeking backward to T+92 and resuming produced exactly one new cascade arrival. During a playing map cut to Inspection bay the clock and transport state continued while the mix included wind and the moving convoy.

Matched 100 m and 1,000 m fuel takes and the dense ammunition window shared the 36-entry sound catalogue. Fuel arrived at T+92.292 and T+94.915. The main ammunition blast arrived at T+133.518, with the same rightward pan of 0.674 in both viewers. All three attacks aligned with zero sample lag at 48 kHz. Mixed correlations were 0.999, 0.891 and 0.954, with the distant blast most affected by the continuous mix. Correlations exceeded 0.9999 after accounting for the separately recorded continuous stem. Candidate captures peaked at −9.82 dBFS with zero clipped samples. [Native audio comparison](stage12a-evidence/audio.json)

## Preservation and measurements

The paired viewers used Stage 11B commit `67bc52b` and the dependency manifests present at intake. Both viewers ran against the same installed tools. The map and scenario authorities, Stage 7C construction and presentation pins, 29 runtime snapshots, 51 event IDs and times, and 2,523 camera frames matched. All 17 rendered viewpoints matched their draw, triangle and shadow submissions. The tested interior canvas rectangle matched pixel for pixel in every viewpoint.

Across three alternating pairs of fresh browser starts with sound off, median first HUD was 3.150 s on the reference and 3.079 s on the candidate. First draw was 4.913 s and 4.984 s, and viewer readiness was 6.950 s and 6.993 s. The first Wasp loop was scheduled 533 ms and 509 ms after enabling sound during playback. Chrome reported 5.3 ms of base latency and 24 ms of device output latency on both sides. Sound off started with zero audio contexts and zero sound implementation requests.

The warm frame trials ran separately from capture at 1280 × 720. Each trial measured eight seconds at 1×, after traversing the same window for warmup. The ammunition window ran from T+128 to T+136 and the east landing window from T+166.5 to T+174.5. Median frame interval was 16.7 ms in every run.

| Viewer and panel         | Sound | Ammunition P95 | East landing P95 |
| ------------------------ | ----- | -------------: | ---------------: |
| Stage 11B reference      | Off   |        17.6 ms |          33.1 ms |
| Stage 12A closed         | Off   |        17.6 ms |          17.5 ms |
| Stage 12A open on map    | Off   |        33.1 ms |          17.5 ms |
| Stage 11B reference      | On    |        17.7 ms |          17.7 ms |
| Stage 12A closed         | On    |        17.5 ms |          17.5 ms |
| Stage 12A open on map    | On    |        33.1 ms |          17.6 ms |
| Stage 12A open on events | On    |        32.7 ms |          33.3 ms |

The map's React subtree reached 1.1 ms render P95 and the full open panel reached 3.2 ms in the busiest ammunition runs. The event pane reached 1.3 ms render P95. Open-panel runs had up to three frame intervals above 50 ms in an eight-second sample. Every trial recorded one full-world cache miss per observed simulation time. [Startup and frame measurements](stage12a-evidence/verification.json)

Both TypeScript no-emit checks, lint, repository formatting and Git whitespace checks passed. All 99 focused tests passed, including the nine new map and event checks. The reference suite passed 859 tests and produced six historical dependency-manifest hash failures across Stages 6B, 6C and 7A. The required `pnpm test:run --maxWorkers=2` passed 867 candidate tests, reproduced those six failures with identical expected and received hashes, and hit the existing Stage 7C geometry test's five-second deadline. That geometry test passed in isolation at the default deadline on both the reference and candidate, taking 4.250 s and 4.502 s. The candidate repeat with a 15-second CLI deadline passed 868 tests and reported the six inherited hash failures. The captured Stage 7C outputs and both fixture files match the reference. [Test and fixture receipts](stage12a-evidence/verification.json)

## Limits

The chart uses a fixed 14 km × 10 km extent. At that scale the convoy, embarked cargo and ashore LAV formations read as groups. Precise inspection remains available through the original camera presets. The audio results come from the native digital output. The browser tests used headed Chrome on Apple M4 and emulated touch for the compact layouts.
