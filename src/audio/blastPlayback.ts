import { playbackReady, readinessStore } from '@/scene/readiness/readinessStore'
import { deriveRuntimeWorldState } from '@/simulation/runtime'
import { simulationStore } from '@/simulation/store'

import type { ListenerPose } from './propagation'

import { BLAST_SOUNDS } from './blastEvents'
import { BlastMixer } from './blastMixer'
import { LoopMixer, selectLoops } from './loopMixer'
import { ArrivalTracker } from './propagation'

const LOOP_UPDATE_SECONDS = 1 / 18

export class BlastPlayback {
  private readonly context: AudioContext
  private readonly mixer: BlastMixer
  private readonly loops: LoopMixer
  private readonly tracker = new ArrivalTracker(BLAST_SOUNDS)
  private cameraRequest?: number
  private nextLoopUpdate = 0
  private volume = 0
  private readonly unsubscribePlayback: () => void
  private readonly unsubscribeReadiness: () => void

  constructor(context: AudioContext) {
    this.context = context
    this.mixer = new BlastMixer(context)
    this.loops = new LoopMixer(context)
    this.mixer.connectSoundscape(this.loops.input)
    this.unsubscribePlayback = simulationStore.subscribe((next, old) => {
      if (next.transientResetVersion !== old.transientResetVersion) this.clear(next.timeSeconds < old.timeSeconds || next.timeSeconds === 0)
      else if (old.isPlaying && !next.isPlaying) this.clear()
    })
    this.unsubscribeReadiness = readinessStore.subscribe((next, old) => {
      if (old.phase === 'ready' && next.phase !== 'ready') this.clear()
    })
  }

  setVolume(level: number) {
    if (level === 0 || this.volume === 0) this.clear()
    this.volume = level
    this.mixer.volume(level)
  }

  observe(pose: ListenerPose, cameraRequest: number) {
    if (this.volume <= 0 || this.context.state !== 'running' || !playbackReady()) return
    const state = simulationStore.getState()
    const cut = this.cameraRequest !== cameraRequest
    if (cut) {
      this.tracker.jump(false)
      this.mixer.silence()
      this.nextLoopUpdate = 0
    }
    this.cameraRequest = cameraRequest
    const arrivals = this.tracker.sample({ ...pose, time: state.timeSeconds, cameraRequest }, state.isPlaying)
    if (arrivals.length > 0) for (const event of this.mixer.play(arrivals)) this.tracker.markDelivered(event)
    const now = this.context.currentTime
    if (state.isPlaying && now >= this.nextLoopUpdate) {
      // Camera framing and the mounted scene read the same cached runtime
      // result. No additional motion steps are taken to estimate audio load.
      const targets = selectLoops(deriveRuntimeWorldState(state.timeSeconds), pose)
      this.nextLoopUpdate = now + LOOP_UPDATE_SECONDS
      this.loops.reconcile(targets, state.timeSeconds)
    }
  }

  private clear(backward = false) {
    this.tracker.jump(backward)
    this.mixer.silence()
    this.loops.silence()
    this.nextLoopUpdate = 0
  }

  dispose() {
    this.unsubscribePlayback()
    this.unsubscribeReadiness()
    this.loops.dispose()
    this.mixer.dispose()
  }
}
