import type { CameraPreset } from '@/scene/camera/cameraStore'

import { useCameraStore } from '@/scene/camera/cameraStore'
import { playbackReady } from '@/scene/readiness/readinessStore'
import { simulationStore } from '@/simulation/store'

export function previewObservation(time: number, preset?: CameraPreset) {
  if (!playbackReady()) return false
  const camera = useCameraStore.getState()
  const { pause, seek } = simulationStore.getState()
  camera.leaveGuide()
  pause()
  seek(time)
  if (preset) camera.requestPreset(preset)
  return true
}

export function viewObservationPlace(preset: CameraPreset) {
  if (!playbackReady()) return
  useCameraStore.getState().requestPreset(preset)
}
