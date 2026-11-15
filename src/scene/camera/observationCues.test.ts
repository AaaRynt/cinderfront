import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'

import { useCameraStore } from './cameraStore'
import { HIGHLIGHT_CUES, OBSERVATION_CUES, observationCueAt } from './observationCues'

afterEach(() => useCameraStore.getState().requestPreset('overview'))

describe('first F-35B guided departure', () => {
  it('adds only the opening lead-in and describes the shorter establishing view', () => {
    const path = 'src/scene/camera/observationCues.ts'
    const reference = execFileSync('git', ['show', `600df5f:${path}`], { encoding: 'utf8' })
    const current = readFileSync(path, 'utf8')
    const [leadIn] = current.split('\n').filter((line) => line.includes("preset: 'f35-01'"))
    expect(current.replace(`${leadIn}\n`, '').replace('Wasp underway with both aircraft on deck', 'Wasp and the first F-35B launch')).toBe(reference)
    expect(OBSERVATION_CUES.slice(0, 4).map((cue) => [cue.atSeconds, cue.preset])).toEqual([
      [0, 'wasp'],
      [3, 'f35-01'],
      [11, 'f35-02'],
      [21.5, 'radar-hill'],
    ])
    expect(HIGHLIGHT_CUES).toHaveLength(4)
    expect(observationCueAt(2.99).preset).toBe('wasp')
    expect(observationCueAt(3).preset).toBe('f35-01')
  })

  it('requests a single camera per crossing or new seek destination and yields to manual selection', () => {
    const camera = useCameraStore.getState
    camera().enableGuide(0)
    const start = camera().requestId
    const frames = [
      [2.999, 'wasp', 0],
      [3, 'f35-01', 1],
      [5, 'f35-01', 1],
      [10.99, 'f35-01', 1],
      [11, 'f35-02', 2],
      [21.5, 'radar-hill', 3],
      [4, 'f35-01', 4],
      [2, 'wasp', 5],
      [173, 'lcac-east', 6],
    ] as const
    for (const [time, preset, requests] of frames) {
      camera().syncGuide(time)
      expect(camera().preset).toBe(preset)
      expect(camera().requestId - start).toBe(requests)
    }
    camera().requestPreset('harbor')
    camera().syncGuide(6)
    expect(camera().guidedCue).toBeNull()
    expect(camera().preset).toBe('harbor')
    expect(camera().requestId - start).toBe(7)
  })
})
