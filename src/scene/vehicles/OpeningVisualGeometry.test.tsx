import { writeFileSync } from 'node:fs'
import { Box3, CylinderGeometry, Group, Matrix4, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'

import type { Pose3 } from '@/simulation/types'

import { deriveAircraftState, deriveWaspState } from '@/simulation/derive'
import { appendModel } from '@/test/inspectModel'

import { F35BModel } from './F35BModel'
import { WaspModel } from './WaspModel'

const deckTop = 13.175

function mesh(object: Object3D, name: string) {
  const child = object.getObjectByName(name)
  if (!(child instanceof Mesh)) throw new Error(`Missing render mesh ${name}`)
  return child as Mesh<BufferGeometry>
}

function vertices(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position')
  return Array.from({ length: position.count }, (_, index) => new Vector3().fromBufferAttribute(position, index))
}

function makeShip() {
  const root = new Group()
  appendModel(root, <WaspModel />)
  return root
}

function makeAircraft() {
  const root = new Group()
  appendModel(root, <F35BModel />)
  return root
}

function place(root: Object3D, { position, rotation }: Pose3) {
  root.position.set(position.x, position.y, position.z)
  root.rotation.set(rotation.x, rotation.y, rotation.z)
  root.updateMatrixWorld(true)
}

function boxFor(object: Object3D, inverse: Matrix4, include: (leaf: Mesh) => boolean = () => true) {
  const bounds = new Box3()
  const part = new Box3()
  const matrix = new Matrix4()
  object.traverseVisible((leaf) => {
    if (!(leaf instanceof Mesh) || !include(leaf)) return
    if (!leaf.geometry.boundingBox) leaf.geometry.computeBoundingBox()
    bounds.union(part.copy(leaf.geometry.boundingBox!).applyMatrix4(matrix.multiplyMatrices(inverse, leaf.matrixWorld)))
  })
  return bounds
}

function separation(a: Box3, b: Box3) {
  return Math.max(a.min.x - b.max.x, b.min.x - a.max.x, a.min.y - b.max.y, b.min.y - a.max.y, a.min.z - b.max.z, b.min.z - a.max.z)
}

function gearPivots(root: Object3D) {
  return [root.getObjectByName('f35-nose-gear-pivot')!, root.getObjectByName('f35-port-gear-pivot')!, root.getObjectByName('f35-starboard-gear-pivot')!] as const
}

function applyGear(root: Object3D, fold: number) {
  root.getObjectByName('f35-landing-gear')!.visible = 1 - fold > 0.015
  const [nose, port, starboard] = gearPivots(root)
  nose.rotation.x = fold * -1.2
  port.rotation.z = fold * -1.05
  starboard.rotation.z = fold * 1.05
}

function keepMetrics(file: string, values: object) {
  if (process.env.CINDERFRONT_STAGE9D_MEASUREMENTS === '1') writeFileSync(`stage9d-review.local/${file}.json`, JSON.stringify(values, null, 2) + '\n')
}

describe('opening model geometry', () => {
  it('keeps the original flight deck and elevator support planes and the ship and aircraft dimensions', () => {
    const ship = makeShip()
    const deck = mesh(ship, 'wasp-flight-deck')
    const support = vertices(deck.geometry).filter((point) => point.y === Math.fround(deckTop))
    const footprint = [
      [0, -126.6],
      [-11.8, -113],
      [-15.9, -91],
      [-15.9, 126.6],
      [15.9, 126.6],
      [15.9, -91],
      [11.8, -113],
    ]
    for (const [x, z] of footprint) expect(support.some((p) => p.x === Math.fround(x!) && p.z === Math.fround(z!))).toBe(true)
    expect(Math.max(...vertices(deck.geometry).map((p) => p.y))).toBe(Math.fround(deckTop))

    const top = vertices(mesh(ship, 'wasp-elevator-decks').geometry).filter((p) => p.y === Math.fround(12.97))
    for (const [x0, x1, z0, z1] of [
      [-19.5, -14.1, 39, 57],
      [14.1, 19.5, -63, -45],
    ]) {
      for (const x of [x0!, x1!]) for (const z of [z0!, z1!]) expect(top.some((p) => p.x === Math.fround(x) && p.z === Math.fround(z))).toBe(true)
    }
    const hull = mesh(ship, 'wasp-hull').geometry.boundingBox!
    expect([hull.min.y, hull.min.z, hull.max.z]).toEqual([-8.2, -126.6, 126.6].map(Math.fround))
    const aircraft = makeAircraft()
    const outer = mesh(aircraft, 'f35-airframe')
    outer.geometry.computeBoundingBox()
    expect(outer.geometry.boundingBox!.min.x).toBeCloseTo(-5.35, 6)
    expect(outer.geometry.boundingBox!.max.x).toBeCloseTo(5.35, 6)
    expect(outer.geometry.boundingBox!.min.z).toBeCloseTo(-7.8, 6)
    expect(mesh(aircraft, 'f35-canopy').material).toMatchObject({ transparent: false, opacity: 1 })
    expect(mesh(ship, 'wasp-bridge-windows').material).toMatchObject({ transparent: false, opacity: 1 })
    ship.updateMatrixWorld(true)
    aircraft.updateMatrixWorld(true)
    expect(boxFor(aircraft, new Matrix4(), (part) => part.name !== 'f35-engine-glow').max.z).toBeCloseTo(7.8, 6)
  })

  it('keeps the fan and nozzle sweeps clear and retains the original tire support under the added gear hardware', () => {
    const aircraft = makeAircraft()
    const rotor = vertices(mesh(aircraft, 'f35-fan-blades').geometry)
    const liner = vertices(mesh(aircraft, 'f35-fan-bay').geometry)
    const radius = Math.max(...rotor.map((p) => Math.hypot(p.x, p.z)))
    const radialClearance = Math.min(...liner.map((p) => Math.hypot(p.x, p.z + 0.28))) * Math.cos(Math.PI / 24) - radius
    const floorClearance = Math.min(...rotor.map((p) => p.y)) + 0.99 - Math.min(...liner.map((p) => p.y))
    expect(radialClearance).toBeGreaterThan(0.02)
    expect(floorClearance).toBeGreaterThan(0.1)
    const door = ['f35-lift-fan-door', 'f35-lift-fan-door-ribs'].flatMap((name) => vertices(mesh(aircraft, name).geometry))
    // Rotating up over the full hinge travel can only raise points forward of the hinge.
    expect(door.every((p) => p.y >= 0 && p.z <= 0)).toBe(true)
    const doorClearance = 1.04 + Math.min(...door.map((p) => p.y)) * Math.cos(1.18) - (0.99 + Math.max(...rotor.map((p) => p.y)))
    expect(doorClearance).toBeGreaterThan(0.02)
    const nozzle = vertices(mesh(aircraft, 'f35-nozzle-petals').geometry)
    const tails = vertices(mesh(aircraft, 'f35-tail-surfaces').geometry)
    // The yaw-neutral deflection rotates around X, so the nozzle's lateral envelope is invariant.
    const lateralNozzleClearance = Math.min(...tails.map((p) => Math.abs(p.x))) - Math.max(...nozzle.map((p) => Math.abs(p.x)))
    expect(lateralNozzleClearance).toBeGreaterThan(0.009)

    const [nose, port, starboard] = gearPivots(aircraft)
    const wheels = [mesh(nose, 'f35-nose-wheel'), mesh(port, 'f35-main-wheel'), mesh(starboard, 'f35-main-wheel')]
    const hardware = [mesh(nose, 'f35-nose-gear-hardware'), mesh(port, 'f35-main-gear-hardware'), mesh(starboard, 'f35-main-gear-hardware')]
    const references = [new CylinderGeometry(0.22, 0.22, 0.12, 12), new CylinderGeometry(0.29, 0.29, 0.14, 12)]
    for (const [i, wheel] of wheels.entries()) {
      const reference = references[i === 0 ? 0 : 1]!
      for (const attribute of ['position', 'normal', 'uv']) expect(wheel.geometry.getAttribute(attribute).array).toEqual(reference.getAttribute(attribute).array)
      expect(wheel.geometry.index?.array).toEqual(reference.index?.array)
    }
    references.forEach((geometry) => geometry.dispose())
    const target = new Vector3()
    const lowest = (points: Vector3[], matrix: Matrix4) => Math.min(...points.map((p) => target.copy(p).applyMatrix4(matrix).y))
    const wheelPoints = wheels.map((wheel) => vertices(wheel.geometry))
    const hardwarePoints = hardware.map((part) => vertices(part.geometry))
    let supportMargin = Infinity
    let gearSeparation = Infinity
    for (let i = 0; i <= 118; i++) {
      applyGear(aircraft, i / 120)
      aircraft.updateMatrixWorld(true)
      const boxes = [nose, port, starboard].map((pivot) => boxFor(pivot, new Matrix4()))
      gearSeparation = Math.min(gearSeparation, separation(boxes[0]!, boxes[1]!), separation(boxes[0]!, boxes[2]!), separation(boxes[1]!, boxes[2]!))
      for (const [index, wheel] of wheels.entries()) {
        supportMargin = Math.min(supportMargin, lowest(hardwarePoints[index]!, hardware[index]!.matrixWorld) - lowest(wheelPoints[index]!, wheel.matrixWorld))
      }
    }
    expect(supportMargin).toBeGreaterThan(0.02)
    expect(gearSeparation).toBeGreaterThan(0.1)
    keepMetrics('mechanical-clearance', { radialClearance, floorClearance, doorClearance, lateralNozzleClearance, supportMargin, gearSeparation, gearSamples: 119 })
  })

  it('keeps the new solid details off the deck and clear of the island, elevators and other aircraft through the opening', () => {
    const ship = makeShip()
    const a = makeAircraft()
    const b = makeAircraft()
    const inverse = new Matrix4()
    const sideDetails = ['wasp-elevator-decks', 'wasp-elevator-hardware', 'wasp-deck-edge-fittings']
    const fixed = ['wasp-island', 'wasp-island-hardware', 'wasp-bridge-windows'].map((name) => boxFor(mesh(ship, name), new Matrix4()))
    for (const name of sideDetails) {
      const points = vertices(mesh(ship, name).geometry)
      for (const side of [-1, 1]) fixed.push(new Box3().setFromPoints(points.filter((p) => side * p.x > 0)))
    }
    const deck = new Box3(new Vector3(-15.9, 12.025, -126.6), new Vector3(15.9, deckTop, 126.6))
    const solid = (part: Mesh) => part.name !== 'f35-engine-glow'
    const unseated = (part: Mesh) => solid(part) && !part.name.endsWith('-wheel') && !part.name.endsWith('-gear-hardware')
    let shipGap = Infinity
    let deckGap = Infinity
    let aircraftGap = Infinity
    for (let tick = 0; tick <= 750; tick++) {
      const time = tick / 30
      place(ship, deriveWaspState(time).pose)
      inverse.copy(ship.matrixWorld).invert()
      const aircraftBounds = (
        [
          [a, 'attacker_f35_01'],
          [b, 'attacker_f35_02'],
        ] as const
      ).map(([root, id]) => {
        const state = deriveAircraftState(id, time)
        const { liftFanDoor, rearNozzleDeflectionDegrees, landingGearRetraction } = state.mechanical
        root.getObjectByName('f35-lift-fan-door-pivot')!.rotation.x = liftFanDoor * 1.18
        root.getObjectByName('f35-nozzle-pivot')!.rotation.x = (rearNozzleDeflectionDegrees / 90) * 1.34
        applyGear(root, landingGearRetraction)
        place(root, state.pose)
        const bound = boxFor(root, inverse, solid)
        for (const obstacle of fixed) shipGap = Math.min(shipGap, separation(bound, obstacle))
        deckGap = Math.min(deckGap, separation(boxFor(root, inverse, unseated), deck))
        return bound
      })
      aircraftGap = Math.min(aircraftGap, separation(aircraftBounds[0]!, aircraftBounds[1]!))
    }
    expect(deckGap).toBeGreaterThan(0.2)
    expect(shipGap).toBeGreaterThan(2)
    expect(aircraftGap).toBeGreaterThan(10)
    keepMetrics('ship-clearance', { deckGap, shipGap, aircraftGap, samples: 751 })
  })
})
