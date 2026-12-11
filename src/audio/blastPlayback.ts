import { playbackReady, readinessStore } from '@/scene/readiness/readinessStore'
import { simulationStore } from '@/simulation/store'

import type { ListenerPose } from './propagation'

import { BLAST_SOUNDS } from './blastEvents'
import { BlastMixer } from './blastMixer'
import { ArrivalTracker } from './propagation'

export class BlastPlayback {
  private readonly context: AudioContext
  private readonly mixer: BlastMixer
  private readonly tracker = new ArrivalTracker(BLAST_SOUNDS)
  private cameraRequest?: number
  private volume = 0
  private readonly unsubscribePlayback: () => void
  private readonly unsubscribeReadiness: () => void

  constructor(context: AudioContext) {
    this.context = context
    this.mixer = new BlastMixer(context)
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
    if (this.cameraRequest !== cameraRequest) this.clear()
    this.cameraRequest = cameraRequest
    const arrivals = this.tracker.sample({ ...pose, time: state.timeSeconds, cameraRequest }, state.isPlaying)
    if (arrivals.length > 0) for (const event of this.mixer.play(arrivals)) this.tracker.markDelivered(event)
  }

  private clear(backward = false) {
    this.tracker.jump(backward)
    this.mixer.silence()
  }

  dispose() {
    this.unsubscribePlayback()
    this.unsubscribeReadiness()
    this.mixer.dispose()
  }
}
