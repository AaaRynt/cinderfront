import type { Camera } from 'three'

import type { BlastPlayback } from './blastPlayback'
import type { ListenerPose } from './propagation'

export type SoundStatus = 'off' | 'starting' | 'enabled' | 'muted' | 'suspended' | 'unavailable'
interface SoundSettings {
  readonly status: SoundStatus
  readonly volume: number
}

const INITIAL_SETTINGS: SoundSettings = { status: 'off', volume: 0.72 }

async function resumeForGesture(context: AudioContext) {
  if (context.state === 'running') return
  let timer = 0
  try {
    await Promise.race([
      context.resume(),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error('Audio activation timed out')), 2500)
      }),
    ])
  } finally {
    window.clearTimeout(timer)
  }
}

/** The HUD owns one optional session. No context or transport subscription
 * exists until an activation gesture, and muting retains the same library. */
export class ViewerAudio {
  private settings = INITIAL_SETTINGS
  private readonly listeners = new Set<() => void>()
  private context?: AudioContext
  private playback?: BlastPlayback
  private generation = 0

  getSettings = () => this.settings

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private publish(settings: SoundSettings) {
    this.settings = settings
    for (const listener of this.listeners) listener()
  }

  setVolume = (value: number) => {
    if (!Number.isFinite(value)) return
    const volume = Math.min(1, Math.max(0, value))
    if (volume === this.settings.volume) return
    if (this.settings.status === 'enabled') this.playback?.setVolume(volume)
    this.publish({ ...this.settings, volume })
  }

  toggle = async () => {
    if (this.settings.status === 'starting') return
    if (this.settings.status === 'enabled') {
      this.playback?.setVolume(0)
      this.publish({ ...this.settings, status: 'muted' })
      return
    }
    const id = ++this.generation
    this.publish({ ...this.settings, status: 'starting' })
    try {
      const context = (this.context ??= new AudioContext({ latencyHint: 'interactive' }))
      context.addEventListener('statechange', this.contextChanged)
      // Request resume synchronously while the browser still has the gesture.
      const [, module] = await Promise.all([resumeForGesture(context), this.playback ? undefined : import('./blastPlayback')])
      if (id !== this.generation) return
      if (context.state !== 'running') throw new Error('Audio is unavailable')
      if (module) this.playback = new module.BlastPlayback(context)
      this.playback?.setVolume(this.settings.volume)
      this.publish({ ...this.settings, status: 'enabled' })
    } catch {
      if (id !== this.generation) return
      this.release()
      this.publish({ ...this.settings, status: 'unavailable' })
    }
  }

  private contextChanged = () => {
    if (this.context?.state === 'closed' && this.settings.status !== 'starting') {
      this.release()
      this.publish({ ...this.settings, status: 'unavailable' })
    } else if (this.context?.state !== 'running' && this.settings.status === 'enabled') {
      this.playback?.setVolume(0)
      this.publish({ ...this.settings, status: 'suspended' })
    }
  }

  isListening() {
    return this.settings.status === 'enabled' && this.settings.volume > 0
  }

  observe(pose: ListenerPose, cameraRequest: number) {
    this.playback?.observe(pose, cameraRequest)
  }

  private release() {
    this.playback?.dispose()
    this.playback = undefined
    const context = this.context
    this.context = undefined
    context?.removeEventListener('statechange', this.contextChanged)
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }

  dispose() {
    this.generation++
    this.release()
    this.publish(INITIAL_SETTINGS)
  }
}

export const viewerAudio = new ViewerAudio()
export const mountedCameraRequests = new WeakMap<Camera, number>()
