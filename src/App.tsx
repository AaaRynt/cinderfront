import { useEffect, useMemo } from 'react'

import type { ObservationCue } from '@/scene/camera/observationCues'
import type { Btr80GroundVehicleGroupState, SimulationSpeed, T72GroundVehicleGroupState } from '@/simulation'
import type { LavGroupState } from '@/simulation/landingCraftTypes'

import { BattlefieldScene } from '@/scene/BattlefieldScene'
import { useCameraStore } from '@/scene/camera/cameraStore'
import { playbackReady, useReadiness } from '@/scene/readiness/readinessStore'
import { deriveRuntimeWorldState, simulationStore, SIMULATION_DURATION_SECONDS, useSimulationStore } from '@/simulation'
import { EVENT_LABELS } from '@/ui/observation/eventLabels'
import { previewObservation } from '@/ui/observation/navigation'
import { SimulationHud } from '@/ui/SimulationHud'

function phaseLabel(value: string) {
  return value.replaceAll('-', ' ')
}

function btrGroupStatus(group: Btr80GroundVehicleGroupState) {
  if (group.activity === 'movement-complete') return '3 holding / 1 disabled'
  const fallbackActive = group.activity === 'turning-to-withdraw' || group.activity === 'withdrawing'
  if (group.disabledCount === 1 && fallbackActive) return '3 withdrawing / 1 disabled'
  if (group.disabledCount === 1) return '1 disabled / 3 operational'
  return phaseLabel(group.activity)
}

function t72GroupStatus(group: T72GroundVehicleGroupState) {
  if (group.activity === 'movement-complete') return '2 holding / 1 destroyed'
  if (group.destroyedCount === 1 && group.withdrawingCount === 2) return '2 withdrawing / 1 destroyed'
  if (group.destroyedCount === 1) return '1 destroyed / 2 halted'
  if (group.activity === 'moving-to-reinforce') return '3 reinforcing'
  return 'reserve'
}

function landingGroupStatus(group: LavGroupState) {
  return `${phaseLabel(group.activity)} · ${group.embarkedCount} aboard / ${group.transferringCount} transfer / ${group.ashoreCount} ashore`
}

function toggleGuide() {
  const camera = useCameraStore.getState()
  if (camera.guidedCue) camera.leaveGuide()
  else camera.enableGuide(simulationStore.getState().timeSeconds)
}

function previewHighlight(cue: ObservationCue) {
  return previewObservation(cue.atSeconds, cue.preset)
}

function SimulationInterface() {
  const time = useSimulationStore((state) => state.timeSeconds)
  const playing = useSimulationStore((state) => state.isPlaying)
  const speed = useSimulationStore((state) => state.speed)
  const readiness = useReadiness((state) => state)
  const pause = useSimulationStore((state) => state.pause)
  const restart = useSimulationStore((state) => state.restart)
  const seek = useSimulationStore((state) => state.seek)
  const setSpeed = useSimulationStore((state) => state.setSpeed)
  const world = useMemo(() => deriveRuntimeWorldState(time), [time])
  useEffect(
    () =>
      simulationStore.subscribe((state, previous) => {
        const camera = useCameraStore.getState()
        if (camera.guidedCue && state.timeSeconds !== previous.timeSeconds) camera.syncGuide(state.timeSeconds)
      }),
    [],
  )
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, button, summary, [role=textbox], [data-hud-scroll]'))) return
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      const state = simulationStore.getState()
      if (!playbackReady() && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.code)) {
        event.preventDefault()
        return
      }
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault()
        if (state.isPlaying) state.pause()
        else if (playbackReady()) state.play()
      } else if (event.code === 'ArrowRight' || event.code === 'ArrowLeft') {
        event.preventDefault()
        state.seek(state.timeSeconds + (event.code === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 10 : 1))
      } else if (event.code === 'Home' || event.code === 'End') {
        event.preventDefault()
        state.seek(event.code === 'Home' ? 0 : SIMULATION_DURATION_SECONDS)
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [])
  const latestEvent = world.reachedEvents.at(-1) ?? world.reachedEvents[0]

  const battlefieldStatus = {
    aircraft01: world.runtime.aircraft ? (world.runtime.aircraft.attacker_f35_01.visible ? 'egress' : 'departed') : phaseLabel(world.aircraft.attacker_f35_01.phase),
    aircraft02: world.runtime.aircraft ? (world.runtime.aircraft.attacker_f35_02.visible ? 'egress' : 'departed') : phaseLabel(world.aircraft.attacker_f35_02.phase),
    lcacWest: phaseLabel(world.landing.crafts.attacker_lcac_01.activity),
    lcacEast: phaseLabel(world.landing.crafts.attacker_lcac_02.activity),
    lavWest: landingGroupStatus(world.landing.groups.attacker_lav_group_01),
    lavEast: landingGroupStatus(world.landing.groups.attacker_lav_group_02),
    embarkedPayload: `${world.landing.operationalPayloadCount} operational LAV-25s · ${world.landing.embarkedCount} aboard / ${world.landing.transferringCount} transferring / ${world.landing.ashoreCount} ashore`,
    pantsir: world.persistent.pantsirWreck ? 'wreck / fire' : phaseLabel(world.pantsir.phase),
    secondaryPantsir: world.secondaryPantsir.status,
    primaryRadar: world.persistent.primaryRadarDestroyed ? 'destroyed / secondary active' : phaseLabel(world.radar.primaryPhase),
    talwar: phaseLabel(world.stage3.talwar.phase),
    molniya: world.runtime.survivors?.molniya.mapPresence === 'departed' ? 'departed · damaged survivor' : phaseLabel(world.stage3.molniya.phase),
    btrGroup: btrGroupStatus(world.stage4b.btrGroup),
    t72Group: t72GroupStatus(world.stage4b.t72Group),
    su30Group: world.stage4b2b.survivorCount === 2 && Object.values(world.stage4b2b.aircraft).every((aircraft) => !aircraft.visible) ? `2 departed · ${world.stage4b2b.damagedCount} damaged` : world.stage4b2b.status,
    supportPhase: time > 180 && world.stage4b2c.convoy.holdingCount === 6 ? 'withdrawal complete · holding' : world.stage4b2c.convoy.phase.replaceAll('_', ' '),
    supportOutcome: world.stage4b2c.convoy.outcome === 'survived' ? `6 survived · ${world.stage4b2c.convoy.holdingCount} hold / ${world.stage4b2c.convoy.repositioningCount} reposition / ${world.stage4b2c.convoy.withdrawingCount} withdrawing` : '6 operational · 2 fire / 1 engineering / 1 recovery / 2 logistics',
    industrial: world.stage3.industrial.ammunitionCompoundDestroyed ? 'fuel and ammunition sites destroyed' : world.stage3.industrial.blackoutFraction > 0 ? 'partial blackout / fires active' : world.stage3.industrial.pipelineIgnited ? 'fuel-transfer fire active' : 'operational',
  }

  return (
    <SimulationHud
      battlefieldStatus={battlefieldStatus}
      duration={SIMULATION_DURATION_SECONDS}
      latestEvent={{
        code: latestEvent.id,
        label: EVENT_LABELS[latestEvent.id],
        time: latestEvent.atSeconds,
      }}
      localTime={world.localTimeLabel}
      onPreviewHighlight={previewHighlight}
      onRestart={restart}
      onSeek={(time) => {
        if (playbackReady()) seek(time)
      }}
      onSpeedChange={(nextSpeed: SimulationSpeed) => setSpeed(nextSpeed)}
      onToggleGuide={toggleGuide}
      onTogglePlayback={() => {
        if (playing) pause()
        else if (playbackReady()) simulationStore.getState().play()
      }}
      readiness={readiness}
      playing={playing}
      relativeTime={world.relativeTimeLabel}
      speed={speed}
      time={time}
      world={world}
    />
  )
}

export default function App() {
  return (
    <main className="app-shell">
      <BattlefieldScene />
      <SimulationInterface />
    </main>
  )
}
