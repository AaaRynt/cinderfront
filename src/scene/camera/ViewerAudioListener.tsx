import { useFrame } from '@react-three/fiber'

import { mountedCameraRequests, viewerAudio } from '@/audio/viewerAudio'

import { useCameraStore } from './cameraStore'

export function ViewerAudioListener() {
  useFrame(({ camera }) => {
    if (!viewerAudio.isListening()) return
    const request = mountedCameraRequests.get(camera)
    if (request === undefined || request !== useCameraStore.getState().requestId) return
    // OrbitControls has applied damping at -1. Sample before the next clock
    // tick so the wave is tested against the time used by this camera pose.
    camera.updateMatrixWorld()
    const m = camera.matrixWorld.elements
    viewerAudio.observe({ position: [m[12]!, m[13]!, m[14]!], right: [m[0]!, m[1]!, m[2]!] }, request)
  }, -0.5)
  return null
}
