# Stage 12B — Observation Panel Performance and Map Zoom

**Map & events** opens on the full 14 km × 10 km Ash Harbor chart. Use **+**, **−** and **Fit map** to change the scale from 1× to 4×. Drag the chart with a mouse or use the four pan buttons. With the chart focused, the arrow keys pan, `+` and `−` zoom, and Home fits the chart. Touch swipes scroll the panel and the pan and zoom buttons move the chart. Chart navigation leaves the observation clock and the current camera request in place.

[Native walkthrough](stage12b-evidence/walkthrough.mp4) · [Desktop overview](stage12b-evidence/desktop-overview.png) · [Harbor and Service courtyard](stage12b-evidence/harbor-regional.png) · [Historical fuel pin](stage12b-evidence/historical-fuel.png) · [Landing approaches](stage12b-evidence/landing-approaches.png) · [Short viewport](stage12b-evidence/short-viewport.png) · [Narrow touch](stage12b-evidence/narrow-touch.png) · [320 px overview](stage12b-evidence/320px-overview.png) · [Late aftermath](stage12b-evidence/late-aftermath.png)

## Revisit the walkthrough

1. In the ready viewer, choose **Support convoy**, enter `51.2` in the observation time field, and press **Go**. Enable sound at 72% and open **Map & events**. Press **+** once. Pan west and north, then drag down and right until **Harbor** and **Courtyard** share the chart.
2. Press **Fit map**, press **Play**, and choose **Inspection bay** on the chart at about T+51.7. The playing clock and speed carry through the camera cut.
3. Open **Events**, search `fuel cascade`, and preview **Central fuel-storage cascade**. The clock pauses at T+92. Press **Show on map** to zoom into the fuel compound. Press **Play** and continue to about T+94.4. The wave reaches the fuel-shock camera at about T+93.
4. In **Events**, search `ammunition` and preview **Primary ammunition bunker detonates** at T+132. Play past T+134, then select **Ammunition compound cook-off begins** to return to T+116. **Show on map** outlines the compound. Preview `west lav` at T+160 and `east lav` at T+166.
5. Search `scripted phase complete`, preview the T+180 entry, then choose **Show on map** for its location status. Open **Events**, clear the search, enable **Guided view**, and play through T+185.5. To see the late aftermath, pause, choose **Fuel storage**, enter `7200`, and press **Go**. Open the **Map** tab. The Molniya key reads **Departed**.

The 23.5-second desktop capture uses the native 1× viewer and stereo master output at 1280 × 720. [Capture settings and action timestamps](stage12b-evidence/media.json)

## Chart behavior and input

The chart uses the original SVG axes and the same XZ projection at every scale. Its cropped view box, destination hit targets, histories and live positions share one coordinate frame. The ruler follows the visible map width. On the compact layouts, **Show on map** brings the selected point below the chart toolbar, and **Fit map** returns the chart to the top of its scroll surface. The pin continues to represent the authored event after playback or a backward seek. An event without a unique location shows its status on the full map.

The **Destinations** disclosure includes all ten camera actions at every scale. An actor in another part of the chart reads **Outside view**. Molniya still reads **Outside map** at T+268.9 and **Departed** at T+7200. The group markers use the exact mounted poses for the convoy and both LCACs. A separate LAV marker appears as detached vehicles move ashore. The attached and transferring counts remain on each craft's row.

Native checks covered 1280 × 720, 1024 × 430, 390 × 770 and 320 × 650. Overview, Harbor, both landing approaches and the focused fuel point matched at each size. Destination centers aligned within 0.011 CSS pixels, both approach gates retained their authored coordinates, and the ruler's largest measured width error was below 0.006 CSS pixels. At 21 overview or regional checkpoints, the projected live positions agreed with mounted scene actors through both ramp handoffs and late aftermath. Mouse dragging, chart keys, touch scrolling and panel dismissal preserved the existing controls outside the chart. [Projection and native input receipts](stage12b-evidence/verification.json)

## Performance diagnosis

The baseline is Stage 12A commit `46d3841`. The first two unchanged-reference contexts reversed their window and panel order. Each trial fixed the camera and returned to the exact starting time after one native traversal for warmup. Ammunition ran from T+128 to T+136, east unloading from T+166.5 to T+174.5, and convoy movement from T+53 to T+61. Sound was on at 72%, the fixed viewport was 1280 × 720 at DPR 1, and the viewer stayed visible and focused. Idle frame medians were 16.7 ms with a 16.8 ms P95 on both contexts. The warm windows measured 16.8–17.5 ms P95. The earlier 33 ms P95 result remains unreproduced. One reference map run during east unloading had two intervals above 50 ms and its repeat had zero.

The frozen timing criteria use ≤20 ms P95 for open panes and regional zoom when both idle cadence and closed playback are stable. They allow up to 2 ms closed-panel P95 difference against the paired stable reference. An increase in intervals above 50 ms counts as recurrent if it repeats against closed playback in the same window and mode across both candidate contexts. Frame samples came from the regular development viewer with the lightweight recorder. React and browser traces, screenshots and PCM recording ran separately. [Frozen criteria and repeated frame records](stage12b-evidence/pacing.json)

The old HUD passed every resolved world through the open panel. On the Map tab that repeated the map shell, destination markup and unchanged legend. On the Events tab the list already skipped stable intervals, while its parent rendered on every tick and all rows were rebuilt at a boundary. The panel now observes only the values it displays. The header reads whole seconds, the event list reads the authored reached count, and individual rows receive stable entry and status props. The map's moving layer reads the existing cached world at the current clock value. Destination controls follow the active camera and viewport. The live key refreshes when a label, presence or group status changes. Lazy loading and unmounting still follow the HUD opener.

The separate four-second convoy traces counted 244 Strict Mode renders of the reference panel shell and 244 of its live key. Both counts fell to zero during candidate playback. Both overviews applied 242 actor transform changes. The candidate traced panel render P95 fell from 1.9 to 0.3 ms, and total render time fell from 87.7 to 17.1 ms. Regional zoom measured 0.2 ms render P95. The single measured Map mount took 2.3 ms of rendering and 8.6 ms of commit effects on the reference, and 3.4 ms of rendering and 7.7 ms of commit effects on the candidate. Steady commit effects rounded to zero at the profiler's resolution.

The Events trace crossed two authored boundaries, at T+132 and T+133. In the candidate, the list rendered only at those boundaries and two individual rows updated. The traced render total fell from 36.6 to 0.4 ms. Browser layout, paint and compositing activity remained close in the paired traces. Over four seconds of convoy playback, layout was 18.7 versus 18.2 ms, paint 14.3 versus 14.0 ms, and layerization 12.6 versus 13.3 ms. Compositor commits were counted without complete duration samples. Each case made 121 full-world cache misses for 121 clock values. The moving layer's 244 additional calls in development Strict Mode were cache hits. [React, browser and runtime measurements](stage12b-evidence/pacing.json)

## Repeated playback measurements

The final order was candidate, reference, reference, candidate. Every window had a 16.7 ms median. Idle P95 measured 16.8–16.9 ms. The table gives the two measured P95 values as a range for each condition. The last two columns sum interval counts across all six windows in that row.

| Viewer and pane            | Ammunition P95 | East unloading P95 |   Convoy P95 | Above 33.3 ms | Above 50 ms |
| -------------------------- | -------------: | -----------------: | -----------: | ------------: | ----------: |
| Stage 12A closed           |   16.8–17.7 ms |       17.2–17.4 ms | 17.2–17.8 ms |             1 |           0 |
| Stage 12A Map              |   16.8–17.6 ms |       16.8–17.7 ms | 17.2–17.5 ms |             4 |           0 |
| Stage 12A Events           |   16.8–17.6 ms |       16.9–17.6 ms | 17.0–17.7 ms |             1 |           0 |
| Stage 12B closed           |   17.0–18.1 ms |       16.8–18.0 ms | 17.1–17.5 ms |             1 |           0 |
| Stage 12B Map              |   17.0–17.3 ms |       17.1–18.1 ms | 17.1–17.7 ms |             0 |           0 |
| Stage 12B Events           |   16.8–17.7 ms |       16.8–17.9 ms | 16.9–17.5 ms |             0 |           0 |
| Stage 12B regional map, 2× |   17.0–17.6 ms |       16.8–18.0 ms | 17.0–17.9 ms |             0 |           0 |

All six pairs met the stable-cadence criteria. The candidate's closed P95 varied from −0.4 to +0.6 ms against its matched reference. Relative to closed playback in the same candidate context, the Map differences ranged from −0.8 to +0.3 ms, Events from −0.4 to 0.0 ms, and regional zoom from −0.5 to +0.4 ms. Both versions' second contexts showed somewhat higher P95 values across multiple modes, including closed playback. The repeated runs meet the frame-budget targets. The cause of the earlier Stage 12A 33 ms readings remains unresolved. [Full repeated timings and paired deltas](stage12b-evidence/pacing.json)

## Guide, sound and resource ownership

The original transport still pauses event previews at their authored time and selects a suitable existing camera. The native walkthrough used a live manual cut to Inspection bay in the convoy mix, followed by the T+92 preview, a forward play through the blast arrival and a backward preview. Search, focus and the chosen view remain stable while playback advances. The current timeline event opens its row without moving the clock.

At the T+51.73 cut, the speed and transient reset version stayed in place, and the mix continued with wind and all six convoy voices. The fuel wave reached the camera at T+92.995. A seek backward from T+97 crossed the wave again exactly once on resume. Native WebGL loss paused at T+92.533 and recovery kept that time, the camera request and the regional map view. The location and preview actions were disabled until graphics were ready.

Six repeated tab, open, close, seek and restart cycles reused one Three renderer, one scene root and one audio context with 29 buffers. The idle graph returned to four routing nodes. The measured simulation subscriptions were 11 closed and 13 in either pane with no preview selected. Each restart refreshed the Wasp marker from T+0 while retaining the chart view, and dismissal removed the panel and restored focus. [Native interaction and ownership receipts](stage12b-evidence/verification.json)

The uninterrupted open-map guide reached T+190.033 at 1× with the Stage 12A sequence of 11 cues and 31 distinct blast arrivals. The audio graph reached ten active loops and six fading voices. Digital master samples were zero from 200 to 550 ms after the fuel preview. The paired audio runs used the overview on Stage 12A and regional zoom on Stage 12B. The 100 m and 1,000 m fuel arrivals matched at T+92.292 and T+94.915. The dense ammunition run reproduced all 16 arrival identities and its T+133.518 main blast. All three attacks aligned with zero lag at 48 kHz. Candidate captures peaked at −9.81 dBFS with zero clipped samples. [Digital sound comparison](stage12b-evidence/audio.json)

## Preservation and validation

Both sides used the same installed tools and the same manifest bytes. The map, scenario, runtime, camera and audio sources and both Stage 7C fixture pins matched the reference. Native sampling matched 29 resolved world states, 51 event IDs and times, 2,523 camera frames across three viewport sizes, and the 11 guide cues and four Highlights. The 17 rendered viewpoints matched draw, triangle and shadow submissions. The sampled interior canvas pixels matched in every pair and across the chart-only zoom and pan at T+53.

In three alternating fresh browser pairs, median graphics readiness with sound off was 5.144 s for the reference and 5.069 s for the candidate. The first draw was 3.724 s and 3.666 s. The median first loop schedule after activating sound in the playing viewer was 401 ms and 390 ms. A clean checkout with the candidate source loaded through the regular Vite development server with the review directory absent. It passed opening, zoom, keyboard panning, fuel preview, tab changes, playback focus and dismissal. [Startup, scene and clean viewer receipts](stage12b-evidence/verification.json)

Both TypeScript no-emit checks, lint, formatting and Git whitespace passed. The 103 focused tests passed. The default `pnpm test:run --maxWorkers=2` passed 872 candidate tests and repeated the six historical manifest-hash failures with identical hashes. The reference passed 867 tests, had the six hash failures and reached the five-second timeout on the existing Stage 7C construction check. The isolated geometry check passed on both versions at the original deadline, taking 3.936 s and 3.892 s. [Test results and fixture hashes](stage12b-evidence/verification.json)

## Limits

The timing and geometry observations apply to headed Chrome on Apple M4 and the recorded display cadence. The compact input checks used touch emulation. Short viewports use the panel's vertical scroll to reveal the full chart and live key. The audio measurements used the viewer's digital stereo output. The chart remains a fixed-extent map of authored locations and groups. The original camera presets provide individual vehicle inspection.
