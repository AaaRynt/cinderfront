# Stage 11A — Procedural Blast Audio and Sound Propagation

Ash Harbor's normal viewer starts silent. Use **Sound off** in the header, or focus the sound button and press Enter or Space. The master volume defaults to 72%. The same button mutes playback, retries a failed activation, or resumes a suspended audio context. The volume slider accepts arrow keys. [Viewer comparison](stage11a-evidence/viewer-comparison.jpg)

## Audition

| Recording                                                                              | What to listen for                                                                                                                            |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [Fuel cascade at 100 m and 1,000 m](stage11a-evidence/fuel-near-far.mp4)               | Two successive takes of the T+92 visual emission at the same master setting. The far attack arrives later and has less high-frequency energy. |
| [Ammunition cook-off and main detonation](stage11a-evidence/ammunition.mp4)            | Individual pulses reach the listener through the T+132 event. The recorded interval has 16 attacks and up to three simultaneous voices.       |
| [Talwar, the dry-wash bridge, and lead armor](stage11a-evidence/ship-bridge-armor.mp4) | Both ship impacts, the ground burst near the bridge and the shorter armor impact.                                                             |
| [Stereo left, then right](stage11a-evidence/stereo-left-right.m4a)                     | The same T+92 arrival at 343 m with the camera looking to opposite sides of the source.                                                       |

The recordings use the actual viewer at native 1×. Segment cards give the visual emission and calculated direct-wave arrival in observation seconds. Audio was tapped after the master gain and dynamics in Web Audio. The exports retain the captured levels. [Clip windows and synchronization](stage11a-evidence/media.json)

## Event coverage

The catalog contains 36 one-shot sound events. Fuel uses the currently mounted Stage 4A burst positions. The T+78 pipeline and T+86 tank hit each have one identity across the guided weapon, timeline row and physical burst. The main cascade uses the T+92 foreground flash origin. Ammunition uses the nine authored cook-off pulses, the T+132 main effect at bunker 04, and the three mounted afterbursts. The clock rows for the cook-off phase and the visual shock do not add hits. [Catalog](src/audio/blastEvents.ts) · [Measured catalog and coordinates](stage11a-evidence/measurements.json)

| Sound family              | Authored sources and observation times                                                                                                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fuel cascade              | Central bund at T+92                                                                                                                                                                                 |
| Fuel burst                | Pipeline strike 78, sympathetic trunk rupture 81.2, Tank 05 strike 86, feed line 88.6, bund spill 90.7, Tank 04 shell 95.2, manifold 97.6, Tank 06 rim 101.4, north header 105.6, Tank 02 vent 109.8 |
| Ammunition main           | Bunker 04 at T+132                                                                                                                                                                                   |
| Cook-off                  | T+116.35, 117.25, 118.95, 120.15, 121.95, 123.45, 125.2, 126.75, 128.5, 136.2, 143.7 and 156.4 at their mounted bunkers                                                                              |
| Ship                      | Talwar at T+72 and T+115, Molniya at T+128                                                                                                                                                           |
| Ground                    | Radar Hill near hit at T+36, search radar at T+45, harbor warehouse boundary at T+48, dry-wash bridge flash at T+125                                                                                 |
| Armor and compact impacts | Primary Pantsir at T+42, secondary Pantsir at T+121, BTR at T+133, Su-30 at T+137, lead T-72B at T+158                                                                                               |

Moving actors use their poses at emission. Molniya, the BTR, the Su-30 and the lead T-72B use their mounted local damage or flash offsets. The bridge uses its raised flash position near the existing bridge center. The omitted sounds are continuous fire, smoke and debris, aircraft and missile launches, tracers and engines, and the repeating minor visual-only aftermath puffs. These effects retain their authored timing.

## Propagation and replay

The listener samples the camera after orbit and follow updates. Positions are in the map's local meters, with X east, Y up and Z north. Vertical separation contributes to distance. The scheduler intersects each listener segment with the 343 m/s direct wave, including crossings between updates. An impulse uses the distance, camera-relative right axis and low-pass cutoff at arrival. The distance gain is `(1 + distance / 170)^−1.05`, with an additional smooth fade from 10.5 to 12 km. The low-pass goes from 8.05 kHz at the source toward 850 Hz with distance, and stereo panning uses the camera's right axis.

At 0.5×, 1× and 2×, the wave moves in observation seconds and the sound sample plays at its natural rate. Pause freezes the wave and fades audible tails. Seek and Highlights clear output during the jump. A destination ahead of an undelivered wave remains eligible when playback continues. A destination behind the wave skips the missed attack. This applies to both manual and guided cuts and to camera motion while paused. A backward seek or restart starts a fresh pass. Each event can play once per pass, and muting leaves no queue of missed attacks.

## Arrival and output measurements

The fixed fuel takes use the same 72% master and the same original buffer. The recorded onset is measured on the post-master stereo PCM against the observation time at play. The configured Web Audio dispatch lead is 6 ms. The captured onset followed its scheduled start by approximately another 6 ms. Chrome reported 5.33 ms base latency and 24 ms device output latency separately. These are browser estimates. [Wave and PCM data](stage11a-evidence/measurements.json)

| Distance | Propagation delay | Scheduler T+ | Dispatch T+ | Recorded onset T+ |  Attack RMS | High to mid energy |
| -------: | ----------------: | -----------: | ----------: | ----------------: | ----------: | -----------------: |
|    100 m |           0.292 s |     92.292 s |    92.300 s |          92.343 s | −17.18 dBFS |          −10.02 dB |
|    343 m |           1.000 s |     93.000 s |    93.033 s |          93.052 s | −22.44 dBFS |          −11.53 dB |
|  1,000 m |           2.915 s |     94.915 s |    94.933 s |          94.951 s | −30.02 dBFS |          −17.49 dB |

The scheduler matched the distance prediction within 0.001 ms in all fixed samples. Frame dispatch and the recording clock account for additional onset time. Attack RMS and band energy use the first 171 ms of the measured sound. The high band covers 2.2–8.5 kHz and the mid band 160 Hz–1.1 kHz. The stereo samples measured 15.31 dB of separation in the intended direction at 343 m. Peak level across the captured windows was −9.77 dBFS with zero clipped PCM samples. The densest window peaked at −14.78 dBFS. Compressor reduction reached 0.86 dB in the closest fuel take and was negligible in the dense ammunition take. The weapon and infrastructure effects keep their separate visual clocks.

## Synthesis and ownership

The seven original families combine seeded noise, a transient, a weighted low pulse and a bounded decay. The fuel cascade uses a longer rolling body. The ammunition main uses a sharper crack and a shorter, gritty tail. Metallic modes distinguish ship and compact armor hits from the ground burst. Cinderfront's implementation uses the buffer reuse and bounded allocation concepts from Saltline. Browser activation and mixing use Web Audio. [Editable recipes](src/audio/blastRecipes.ts) · [Web Audio specification](https://www.w3.org/TR/webaudio/) · [Chrome activation behavior](https://developer.chrome.com/blog/web-audio-autoplay/)

| Family          | Buffers | Duration per buffer |
| --------------- | ------: | ------------------: |
| Fuel cascade    |       1 |              4.60 s |
| Fuel burst      |       2 |              1.70 s |
| Ammunition main |       1 |              2.55 s |
| Cook-off        |       2 |              0.92 s |
| Ship            |       2 |              1.70 s |
| Ground          |       2 |              1.26 s |
| Armor           |       2 |              1.27 s |

There are 12 mono buffers, 20.85 seconds of audio at 24 kHz, and 2,001,600 bytes of float PCM. The browser renders them through its 48 kHz context. The viewer downloads zero sound assets. A maximum of four voices can sound together. Louder authored priorities win overlaps, and occupied slots fade out before their replacements start. The mixer uses one master gain, dynamics control and a soft peak guard. Repeated seeks and restarts retained one context and the same library. Released sources disconnected, and teardown removed the transport subscriptions and closed the context.

## Browser verification

The uninterrupted native 1× guide reached T+190.033 with all 11 cuts, 31 distinct audible attacks and no repeated identities. The 8,232 m armor check observed the arrival at T+182.033, after the scripted endpoint. The native pan moved 0.81 m between the two crossing samples and heard the fuel cascade at T+93.848. Both manual and guided destination checks played the pending front on an early cut and skipped the attack on a late cut.

Pause before an arrival, forward and backward seeks, all four silent Highlight previews, repeated scrub and restart cycles, context suspension, and mute/unmute were exercised in the viewer. The T+93 fixed crossing used the same 4.60 s fuel buffer at playback rate 1 at 0.5×, 1×, 2× and through a speed change. When playback paused mid-tail the graph capture was silent by 40 ms. Native WebGL recovery retained the paused time and the camera selected during loss, reused the audio context, and let the pending wave arrive after explicit resume. [Transport, pause waveform and resource checks](stage11a-evidence/measurements.json)

## Visual and performance preservation

Stage 10D commit `1e09cef` is the reference. The 17 matched viewer poses used the same 1,280 × 720 canvas, camera, projection, exposure, draw calls, triangles and shadow submissions. The measured central scene rectangle differed in eight pixels across the 17 pairs, by at most one channel level. The existing HUD accommodates the sound controls. The 412 px viewer places the deployment summary below the wrapping header.

All 29 world checkpoints matched byte for byte after serialization and hashing, including the scripted and aftermath checkpoints. The 51 authored events, 29 camera presets and sampled framing, 11 guide cues and four Highlights match the reference. The map and scenario authorities and both Stage 7C fixture pins match the committed bytes. The historical source audit projects out the listener mount and the exact readiness test selector addition. The regular viewer also passed activation and playback in a copy without the raw review or Saltline directories. [Comparison contract](stage11a-evidence/comparison-contract.json) · [Hashes and render counts](stage11a-evidence/measurements.json)

Readiness timing used three alternating fresh Chrome 158 processes per stage on Apple M4, with ANGLE Metal and device pixel ratio 1. The warm timings were collected separately from screen and PCM recording. First enable took a median 217 ms from keyboard activation through the playable library.

| Measure                     | Stage 10D | Stage 11A muted | Stage 11A enabled |
| --------------------------- | --------: | --------------: | ----------------: |
| Median viewer readiness     |    5.27 s |          5.35 s |                   |
| First traversal of 17 poses |    8.89 s |          8.91 s |                   |
| Dense ammunition warm P95   |   17.6 ms |         16.8 ms |           16.9 ms |
| Fuel warm P95               |   17.6 ms |         16.8 ms |           16.8 ms |

Warm median intervals were 16.7 ms, with zero intervals above 50 ms. All measured budgets passed. The recordings precede the final HUD spacing adjustment and the move of the camera request marker into a shared module. The final comparison locates the desktop frame differences around the HUD, and native playback checks were rerun with the final listener mount.

## Repository checks

Both TypeScript no-emit checks, lint, formatting and Git whitespace checks passed. The full command was `pnpm test:run --maxWorkers=2`, with Node 26.13.0, pnpm 11.10.0 and Vitest 4.1.12 on both sides. Both runs used the same committed manifests. Validation used development servers and no build commands.

| Full-suite run         | Passing tests | Inherited failures |
| ---------------------- | ------------: | -----------------: |
| Stage 10D at `1e09cef` |           835 |                  6 |
| Stage 11A              |           846 |                  6 |

The six historical manifest-hash assertions failed identically in Stage 6B, Stage 6C and Stage 7A. All 11 Stage 11A tests passed, including event deduplication, moving and fixed crossings, playback discontinuities, priority and ownership. [Exact manifest receipts](stage11a-evidence/measurements.json)

## Limitations

The sound layer models the direct wave in open space, with the stereo cue and filtering set at arrival. The recorded onsets measure the viewer's digital output before the OS audio device. Physical loudspeaker latency and a listening pass by ear remain unverified. The supplied clips are the captured mix available for audition.
