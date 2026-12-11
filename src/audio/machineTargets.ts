import type { EmbarkedLavState, LandingCraftState } from '@/simulation/landingCraftTypes'
import type { RuntimeWorldState } from '@/simulation/runtime'
import type { F35AircraftState, Vector3 } from '@/simulation/types'

import { LCAC_APPROACHES } from '@/simulation/landingCraftPaths'
import { clamp, smoothstep } from '@/simulation/math'

import type { SoundPoint } from './blastEvents'
import type { ListenerPose } from './propagation'

import { localMix, loopLayer, loopTarget } from './loopTargets'

const point = ({ x, y, z }: Vector3, rise = 0): SoundPoint => [x, y + rise, z]

function aircraftTarget(pose: ListenerPose, aircraft: F35AircraftState) {
  const { liftFanDoor, downwashStrength, rearNozzleDeflectionDegrees, heatHazeStrength } = aircraft.mechanical
  const mix = localMix(pose, point(aircraft.pose.position), 1800, 160)
  const forward = smoothstep(12, 100, aircraft.speedMetersPerSecond) * (1 - rearNozzleDeflectionDegrees / 90)
  const lift = liftFanDoor * (0.3 + 0.7 * downwashStrength)
  return loopTarget(aircraft.id, mix.pan, [loopLayer('lift', mix.gain * 0.3 * lift, 700 + mix.tone * 2600, 0.8 + 0.22 * lift), loopLayer('jet', mix.gain * (0.02 + 0.18 * heatHazeStrength + 0.15 * forward), 370 + mix.tone * (1700 + 2700 * forward), 0.85 + 0.28 * forward)])
}

// Contact fractions follow all eight actual tire supports. A vehicle keeps
// this graph when the visual root changes from carrier-local to world space.
export function lavContact(wheels: EmbarkedLavState['wheels']) {
  const counts = { deck: 0, ramp: 0, ground: 0 }
  for (const wheel of wheels) counts[wheel.surface]++
  const total = wheels.length || 1
  return { deck: counts.deck / total, ramp: counts.ramp / total, ground: counts.ground / total }
}

function roadTarget(pose: ListenerPose, vehicle: { id: string; position: Vector3; speed: number; acceleration: number }, lav?: EmbarkedLavState) {
  const mix = localMix(pose, point(vehicle.position, 0.9), 380, 68)
  const moving = smoothstep(0, lav ? 5 : 12, vehicle.speed)
  const load = clamp(vehicle.acceleration / (lav ? 2.5 : 3.8), 0, 1)
  const rolling = smoothstep(0, lav ? 2.5 : 8, vehicle.speed)
  const wheels = lav ? lavContact(lav.wheels) : { deck: 0, ramp: 0, ground: 1 }
  const metal = wheels.deck + wheels.ramp
  const presence = lav ? (lav.occupancy === 'embarked' ? 0 : 0.012) : 0.034
  const layers = [loopLayer('diesel', mix.gain * (presence + 0.16 * moving + 0.085 * load), 300 + mix.tone * (1050 + 1200 * load), (lav ? 1.3 : 0.87) + 0.38 * moving + 0.19 * load), loopLayer('tire', mix.gain * (lav ? 0.12 : 0.17) * rolling * wheels.ground, 470 + mix.tone * (lav ? 3350 : 2300), 0.62 + 0.57 * rolling)]
  if (lav) layers.push(loopLayer('steel', mix.gain * rolling * (wheels.deck * 0.115 + wheels.ramp * 0.23), 650 + mix.tone * (1500 + 1450 * wheels.ramp), 0.76 + 0.43 * rolling + 0.12 * metal))
  return loopTarget(vehicle.id, mix.pan, layers)
}

function craftTargets(pose: ListenerPose, craft: LandingCraftState, index: number, time: number) {
  const { fanPower, bowRampProgress, bowRampReady, rampTipPosition } = craft.mechanics
  const land = craft.landContactFraction
  const moving = smoothstep(0, 18, craft.speedMetersPerSecond)
  const mix = localMix(pose, point(craft.pose.position, 2), 930, 142)
  const rampMix = localMix(pose, point(rampTipPosition), 180, 55)
  const route = LCAC_APPROACHES[index]!
  const stroke = (4 * bowRampProgress * (1 - bowRampProgress) * 3.2) / (route.rampReadyAtSeconds - route.beachAtSeconds)
  const age = time - route.rampReadyAtSeconds
  const contact = bowRampReady && land > 0 ? smoothstep(0, 0.055, age) * (1 - smoothstep(0.055, 0.42, age)) : 0
  return [
    loopTarget(craft.id, mix.pan, [loopLayer('craft-fan', mix.gain * fanPower * (0.085 + moving * 0.22), 360 + mix.tone * 2300, 0.66 + 0.48 * fanPower), loopLayer('cushion', mix.gain * fanPower * (0.05 + 0.22 * moving) * (1 - land * 0.72), 420 + mix.tone * (2700 - land * 1650), 0.78 + 0.26 * moving)]),
    loopTarget(`${craft.id}:ramp`, rampMix.pan, [loopLayer('ramp', rampMix.gain * stroke * 0.195, 470 + rampMix.tone * 2200, 0.77 + 0.34 * stroke), loopLayer('contact', rampMix.gain * contact * land * 0.22, 410 + rampMix.tone * 1350)]),
  ]
}

export function machineTargets(world: RuntimeWorldState, pose: ListenerPose) {
  const mix = localMix(pose, point(world.wasp.pose.position, 6), 1750, 280)
  const result = [loopTarget('attacker_wasp', mix.pan, [loopLayer('ship', mix.gain * (0.1 + 0.14 * world.wasp.wakeStrength), 220 + mix.tone * 900)])]
  for (const id of ['attacker_f35_01', 'attacker_f35_02'] as const) {
    if (world.runtime.aircraft?.[id].visible !== false) result.push(aircraftTarget(pose, world.aircraft[id]))
  }
  const { landing, stage4b2c } = world
  landing.orderedCraftIds.forEach((id, i) => result.push(...craftTargets(pose, landing.crafts[id], i, world.timeSeconds)))
  for (const id of stage4b2c.convoy.orderedVehicleIds) {
    const vehicle = stage4b2c.convoy.vehicles[id]
    const direction = vehicle.motionDirection === 'reverse' ? -1 : 1
    result.push(roadTarget(pose, { id, position: vehicle.pose.position, speed: vehicle.speedMetersPerSecond, acceleration: direction * vehicle.accelerationMetersPerSecondSquared }))
  }
  for (const id of landing.orderedPayloadIds) {
    const vehicle = landing.payload[id]
    result.push(roadTarget(pose, { id, position: vehicle.pose.position, speed: vehicle.speedMetersPerSecond, acceleration: vehicle.accelerationMetersPerSecondSquared }, vehicle))
  }
  return result
}
