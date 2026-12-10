import { BoxGeometry, Color, InstancedMesh, Matrix4, StaticDrawUsage, type BufferGeometry } from 'three'

import type { Stage2Materials } from '../stage2/stage2Materials'
import type { WorldPosition, XZPoint } from '../worldData'

import { matrixBetween, transformMatrix } from '../stage2/environment/primitiveLayout'
import { stepFrom } from './boundaryLayout'

export const FIXTURE_BOX = new BoxGeometry(1, 1, 1)

export type Fixture = {
  finish: keyof Stage2Materials
  matrix: Matrix4
  tint?: string
  shape?: BufferGeometry
  casts?: boolean
}
export type HeightAt = (x: number, z: number) => number

export function fixture(finish: Fixture['finish'], position: WorldPosition, size: WorldPosition, yaw: number, tint?: string): Fixture {
  return { finish, matrix: transformMatrix(position, size, yaw), tint }
}

export function bar(finish: Fixture['finish'], a: WorldPosition, b: WorldPosition, width: number, tint?: string): Fixture {
  return { finish, matrix: matrixBetween(a, b, width), tint }
}

export function fittedPad(finish: Fixture['finish'], center: XZPoint, size: XZPoint, axis: XZPoint, heightAt: HeightAt, exposed = 0.18, tint?: string) {
  const normal: XZPoint = [-axis[1], axis[0]]
  const samples = [-0.5, 0, 0.5].flatMap((x) => [-0.5, 0, 0.5].map((z) => heightAt(...stepFrom(stepFrom(center, axis, x * size[0]), normal, z * size[1]))))
  const bottom = Math.min(...samples) - 0.18
  const top = Math.max(...samples) + exposed
  const yaw = -Math.atan2(axis[1], axis[0])
  return { top, bottom, part: fixture(finish, [center[0], (top + bottom) * 0.5, center[1]], [size[0], top - bottom, size[1]], yaw, tint) }
}

export function batchFixtures(name: string, parts: readonly Fixture[], materials: Stage2Materials, castShadow: boolean) {
  const byMaterial = new Map<string, Fixture[]>()
  for (const part of parts) {
    const key = part.finish + ':' + (part.shape?.id ?? 'box') + ':' + (part.casts ?? castShadow)
    const batch = byMaterial.get(key)
    if (batch) batch.push(part)
    else byMaterial.set(key, [part])
  }
  const tint = new Color()
  return [...byMaterial.values()].map((batch, index) => {
    const { shape, finish, casts } = batch[0]!
    const mesh = new InstancedMesh(shape ?? FIXTURE_BOX, materials[finish], batch.length)
    mesh.name = name + '-' + finish + '-' + index
    mesh.castShadow = casts ?? castShadow
    mesh.receiveShadow = true
    for (const [i, part] of batch.entries()) {
      mesh.setMatrixAt(i, part.matrix)
      mesh.setColorAt(i, tint.set(part.tint ?? '#ffffff'))
    }
    mesh.instanceMatrix.setUsage(StaticDrawUsage)
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    return mesh
  })
}
