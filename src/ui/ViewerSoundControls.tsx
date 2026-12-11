import { Volume2, VolumeX } from 'lucide-react'
import { memo, useEffect, useSyncExternalStore } from 'react'

import { viewerAudio } from '@/audio/viewerAudio'

const words = { off: 'Sound off', starting: 'Starting sound', enabled: 'Sound on', muted: 'Muted', suspended: 'Resume sound', unavailable: 'Retry sound' } as const

export const ViewerSoundControls = memo(function ViewerSoundControls({ ready }: { ready: boolean }) {
  const { status, volume } = useSyncExternalStore(viewerAudio.subscribe, viewerAudio.getSettings, viewerAudio.getSettings)
  useEffect(() => () => viewerAudio.dispose(), [])
  const enabled = status === 'enabled'
  const audible = enabled && volume > 0
  const Icon = audible ? Volume2 : VolumeX
  const unavailable = status === 'unavailable'
  const label = enabled && !audible ? words.muted : words[status]
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] text-(--muted)" role="group" aria-label="Viewer sound">
      <button
        aria-label="Toggle sound"
        aria-pressed={enabled}
        aria-describedby="viewer-sound-status"
        className="inline-flex min-h-9 items-center gap-1.5 border border-(--hud-edge) px-2 text-(--ink) hover:bg-(--hud-soft) disabled:opacity-60"
        disabled={status === 'starting' || (!ready && !enabled)}
        onClick={() => void viewerAudio.toggle()}
        type="button"
      >
        <Icon aria-hidden="true" size={14} />
        {label}
      </button>
      <label className="flex min-h-9 items-center gap-1.5">
        Vol
        <input aria-label="Master volume" className="w-16 accent-(--amber-bright)" max={100} min={0} onChange={(event) => viewerAudio.setVolume(event.currentTarget.valueAsNumber / 100)} step={1} type="range" value={Math.round(volume * 100)} />
      </label>
      <span aria-live="polite" className={unavailable ? 'basis-full text-(--amber)' : 'sr-only'} id="viewer-sound-status">
        {unavailable ? 'Audio unavailable' : status === 'suspended' ? 'Audio suspended' : label}
      </span>
    </div>
  )
})
