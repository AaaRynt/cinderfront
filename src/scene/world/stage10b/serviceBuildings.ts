import type { Box, SitePart } from '../stage10a/siteParts'

import { getTerrainHeight } from '../stage2/terrainModel'
import { builder, groundFooting } from '../stage10a/siteParts'
import { ACCOMMODATION, APRON_DRAINS, APRON_HEIGHT_OFFSET, UTILITY_YARD } from './serviceLayout'

type Label = 'gate' | 'mess' | 'repair' | 'quarters' | 'washroom' | 'utilities'

export interface ServiceLabel {
  id: Label | 'junction' | 'wash'
  x: number
  y: number
  z: number
  width: number
  height: number
}

type Cladding = 'concrete' | 'warehouseWall'
interface Opening {
  x: number
  width: number
  sill: number
  height: number
  type: 'window' | 'door' | 'louver'
}

export const SERVICE_BUILDINGS = [
  { name: 'gate office', x: -3030, z: 4431, w: 11, d: 7 },
  { name: 'mess hall', x: -3071, z: 4436, w: 28, d: 11 },
  { name: 'repair bay', x: -3094, z: 4413, w: 22, d: 12 },
  { name: 'accommodation and washroom', ...ACCOMMODATION },
] as const

function shell(box: Box, w: number, d: number, h: number, finish: Cladding, tint: string, openings: readonly Opening[]) {
  const front = -d / 2
  for (const side of [-1, 1]) box(finish, side * (w * 0.5 - 0.12), h * 0.5, 0.14, 0.24, h, d - 0.27, tint)
  box(finish, 0, h * 0.5, d * 0.5 - 0.12, w, h, 0.24, tint)
  let end = -w * 0.5
  for (const { x, width, sill, height, type } of openings) {
    const left = x - width * 0.5
    const top = sill + height
    if (left > end) box(finish, (left + end) * 0.5, h * 0.5, front + 0.12, left - end, h, 0.24, tint)
    if (sill > 0) box(finish, x, sill * 0.5, front + 0.12, width, sill, 0.24, tint)
    box(finish, x, (h + top) * 0.5, front + 0.12, width, h - top, 0.24, tint)
    const pane = type === 'window' ? 'serviceGlass' : type === 'door' ? 'warehouseDoor' : 'darkSteel'
    box(pane, x, sill + height / 2, front + 0.16, width + 0.02, height + 0.018, 0.055, type === 'window' ? '#c1d8d4' : '#c3c5b4')
    const frame = type === 'door' ? 'paintedSteel' : 'steel'
    for (const side of [-1, 1]) {
      box(frame, x + side * width * 0.5, sill + height / 2, front + 0.05, 0.1, height + 0.13, 0.19, '#b7bdae')
      box(frame, x, sill + (side === -1 ? 0 : height), front + 0.049, width + 0.115, 0.103, 0.19, '#c2c2aa')
    }
    if (type === 'window') {
      box('paintedSteel', x, sill + height / 2, front + 0.04, 0.056, height, 0.074, '#d2d6c1')
      box('steel', x, sill - 0.02, front - 0.056, width + 0.17, 0.04, 0.18, '#aeb8ad')
    } else if (type === 'door') {
      box('steel', x + width * 0.32, sill + 1.02, front + 0.045, 0.17, 0.035, 0.086, '#d8d0b1')
    } else {
      for (let i = 1; i < 6; i++) box('steel', x, sill + (height * i) / 6, front + 0.057, width, 0.036, 0.14, '#a0a48e', 0.4)
    }
    end = left + width
  }
  if (end < w * 0.5) box(finish, (end + w * 0.5) * 0.5, h * 0.5, front + 0.12, w * 0.5 - end, h, 0.24, tint)
}

function step(box: Box, x: number, z: number, w: number) {
  box('concrete', x, -0.11, z, w, 0.22, 0.78, '#c3bbab')
  box('concrete', x, -0.24, z - 0.43, w + 0.13, 0.19, 0.52, '#a29c8f')
}

function drainpipe(box: Box, x: number, z: number, height: number) {
  box('steel', x, height * 0.5 + 0.07, z, 0.13, height, 0.13, '#a3b0a8', 0, 'cylinder')
  for (const y of [0.59, height * 0.59, height - 0.12]) box('paintedSteel', x, y, z + 0.056, 0.18, 0.088, 0.17, '#a6aa9b')
  box('steel', x, 0.125, z - 0.12, 0.13, 0.23, 0.13, '#a3b0a8', Math.PI * 0.42, 'cylinder')
}

function pitchedRoof(box: Box, w: number, d: number, eave: number, rise: number, tint: string, wall: string) {
  const half = d / 2 + 0.5
  const rafter = Math.hypot(half, rise)
  const slope = Math.atan2(rise, half)
  box('warehouseWall', 0, eave + rise * 0.5 - 0.035, 0, w, rise, d, wall, 0, 'gable')
  for (const side of [-1, 1]) {
    const angle = side * slope
    box('warehouseRoof', 0, eave + rise * 0.5, side * half * 0.5, w + 0.95, 0.18, rafter, tint, angle)
    box('paintedSteel', 0, eave - 0.013, side * half, w + 1.05, 0.13, 0.16, '#a7aba1')
    for (const x of [-w * 0.5 - 0.46, w * 0.5 + 0.46]) box('paintedSteel', x, eave + rise * 0.5 - 0.019, side * half * 0.5, 0.13, 0.24, rafter + 0.04, '#a5afa9', angle)
  }
  box('paintedSteel', 0, eave + rise + 0.071, 0, w + 1.01, 0.13, 0.37, '#adb2a4')
  drainpipe(box, w * 0.5 - 0.28, -half + 0.066, eave)
}

function label(labels: ServiceLabel[], box: Box, id: Label, position: readonly [number, number, number], world: readonly [number, number, number], width: number, height: number) {
  const [x, y, z] = position
  box('paintedSteel', x, y, z, width + 0.05, height + 0.04, 0.084, '#acb4a4')
  labels.push({ id, x: world[0] + x, y: world[1] + y, z: world[2] + z - 0.046, width, height })
}

function gateOffice(box: Box, ground: (x: number, z: number) => number) {
  shell(box, 11, 7, 3.68, 'concrete', '#e7dfc7', [
    { x: -3.45, width: 1.44, sill: 0, height: 2.34, type: 'door' },
    { x: 1.14, width: 5.8, sill: 1.39, height: 1.18, type: 'window' },
  ])
  box('warehouseRoof', 0, 3.78, -0.53, 12.3, 0.206, 9.1, '#adbbbc', -0.023)
  box('paintedSteel', 0, 3.73, -5.09, 12.3, 0.23, 0.15, '#ced0bb')
  drainpipe(box, 5.72, -4.94, 3.73)
  box('concrete', 0, -0.11, -4.2, 11.1, 0.23, 1.52, '#c6bba7')
  step(box, -3.45, -4.62, 2.05)
  for (const x of [-4.6, 4.6]) {
    const bottom = ground(x, -4.75) - 0.025
    box('steel', x, (bottom + 3.71) / 2, -4.75, 0.16, 3.71 - bottom, 0.16, '#c1c5af')
    box('steel', x, bottom + 0.05, -4.75, 0.27, 0.095, 0.27, '#9c9a88')
  }
  const entry = ground(-9, 2.7)
  box('paintedSteel', -9, entry + 0.71, 2.7, 0.59, 1.44, 0.61, '#ddd0a2')
  box('stripe', -9.35, entry + 3.14, 2.7, 0.135, 4.63, 0.16, '#e3d4ad', -0.1)
  box('darkSteel', -9.24, entry + 1.49, 2.7, 0.28, 0.19, 0.47, '#948374')
}

function messHall(box: Box) {
  shell(box, 28, 11, 4.25, 'warehouseWall', '#e2d0a7', [
    { x: -11.5, width: 2.9, sill: 1.26, height: 1.32, type: 'window' },
    { x: -6.25, width: 2.9, sill: 1.26, height: 1.32, type: 'window' },
    { x: -0.9, width: 2.04, sill: 0, height: 2.44, type: 'door' },
    { x: 4.45, width: 3.36, sill: 1.27, height: 1.32, type: 'window' },
    { x: 10.12, width: 1.41, sill: 0, height: 2.23, type: 'door' },
    { x: 12.28, width: 1.03, sill: 1.48, height: 0.78, type: 'louver' },
  ])
  pitchedRoof(box, 28, 11, 4.21, 1.48, '#c7ab8d', '#e2d0a7')
  box('concrete', 0, -0.13, -6.68, 28.4, 0.26, 2.42, '#c9bda6')
  step(box, -0.9, -7.82, 3.05)
  step(box, 10.12, -7.82, 1.91)
  box('warehouseRoof', 0, 3.23, -6.66, 28.8, 0.17, 2.9, '#c4b59a', -0.073)
  box('paintedSteel', 0, 3.11, -8.08, 28.9, 0.15, 0.17, '#b8ae95')
  for (const x of [-12.8, -7.7, -2.9, 2.1, 7.9, 12.8]) box('paintedSteel', x, 1.57, -7.77, 0.14, 3.16, 0.14, '#c4b99f')
  for (const x of [7.9, 9.06]) {
    box('steel', x, 5.69, 1.62, 0.55, 2.31, 0.73, '#b1b8ac')
    box('darkSteel', x, 6.87, 1.62, 0.73, 0.13, 0.89, '#a4aba3')
  }
  box('steel', 12.13, 0.61, -6.6, 1.02, 1.03, 0.61, '#a7ada6')
  box('darkSteel', 12.13, 0.76, -6.94, 0.66, 0.49, 0.05, '#919b97')
  for (const x of [-9.4, 4.65]) {
    box('paintedSteel', x, 0.48, -6.3, 3.05, 0.11, 0.55, '#b4ad8c')
    for (const dx of [-1.2, 1.2]) box('darkSteel', x + dx, 0.22, -6.3, 0.12, 0.45, 0.42)
  }
}

function workshop(box: Box) {
  for (const x of [-10.6, 10.6]) box('warehouseWall', x, 3.36, 0, 0.36, 6.72, 12, '#c8d1c4')
  box('warehouseWall', 0, 3.37, 5.83, 21.2, 6.74, 0.34, '#bcc7bd')
  for (const x of [-10.6, 0, 10.6]) {
    box('concrete', x, 0.18, -5.59, 0.61, 0.38, 0.58, '#a8a28e')
    box('steel', x, 3.39, -5.59, 0.27, 6.46, 0.34, '#c0c8bd')
    box('stripe', x, 0.91, -5.62, 0.33, 1.17, 0.38, '#d6baa0')
    box('paintedSteel', x, 5.9, -5.09, 0.13, 1.59, 0.13, '#a2b4ad', 0.65)
  }
  box('steel', 0, 6.61, -5.69, 21.6, 0.44, 0.43, '#c3cec4')
  box('warehouseRoof', 0, 6.98, -0.32, 23.9, 0.31, 14.5, '#c2d0d3', -0.042)
  box('paintedSteel', 0, 6.79, -7.57, 23.9, 0.23, 0.19, '#b4c2c5')
  for (const x of [-11.84, 11.84]) {
    box('paintedSteel', x, 6.92, -0.32, 0.15, 0.24, 14.5, '#bbc2bd', -0.042)
    drainpipe(box, x, -7.43, 6.74)
  }
  for (const x of [-5.4, 5.4]) {
    box('darkSteel', x, 6.66, -1.8, 2.16, 0.12, 0.2, '#d5c4a3')
    box('stripe', x, 6.59, -1.8, 1.95, 0.054, 0.143, '#e6d8a9')
  }
  box('warehouseDoor', 5.27, 5.32, -5.55, 9.9, 2.32, 0.19, '#c9cbb7')
  box('steel', 5.27, 4.14, -5.56, 10.02, 0.13, 0.24, '#c5c9b5')
  for (const dx of [-3.25, 3.25]) {
    const x = -5.2 + dx
    box('paintedSteel', x, 1.35, 1.4, 0.53, 2.69, 0.62, '#a8b8a2')
    box('darkSteel', x, 1.87, 1.39, 0.36, 0.27, 0.54, '#889b97')
    box('stripe', x, 0.24, 1.4, 0.68, 0.42, 0.7, '#c8a978')
  }
  for (const x of [-6.57, -3.81]) {
    box('steel', x, 0.22, 1.09, 0.58, 0.23, 4.21, '#a5aaa2')
    box('steel', x, 0.139, -1.28, 0.58, 0.124, 0.67, '#a5aaa2', -0.19)
  }
  box('paintedSteel', -5.14, 0.98, 4.24, 8, 0.29, 1.47, '#bbab88')
  for (const x of [-8.76, -1.49]) box('darkSteel', x, 0.45, 4.17, 0.32, 0.92, 1.12, '#a9aaa0')
  box('warehouseWall', -5.12, 1.9, 5.48, 6.4, 1.07, 0.17, '#ad9478')
  for (const x of [-7.45, -6.74, -4.6, -3.55]) box('steel', x, 1.89, 5.37, 0.1, 0.53, 0.08, '#bbb7a6', 0.08)
  for (const y of [0.56, 0.96, 1.36]) box('steel', 7.82, y, 4.55, 4.1, 0.17, 1.14, '#b1b399')
  for (const x of [6.01, 9.62]) box('darkSteel', x, 0.88, 4.5, 0.13, 1.84, 1.17, '#91a39a')
  box('paintedSteel', 4.9, 0.9, 2.55, 1.51, 1.62, 1.1, '#d1b08b')
  for (const y of [0.58, 0.82, 1.06, 1.31]) box('steel', 4.9, y, 1.974, 1.21, 0.042, 0.08, '#c2b7a4')
  box('paintedSteel', -1.8, 0.66, -1.02, 0.63, 1.32, 0.63, '#b47763', 0, 'drum')
  box('concrete', 0, -0.125, -6.61, 21.98, 0.22, 1.8, '#afa897', 0.05, 'threshold')
}

function accommodation(box: Box) {
  shell(box, 24, 10, 3.87, 'warehouseWall', '#d5dbcd', [
    { x: -9, width: 2.9, sill: 1.31, height: 1.13, type: 'window' },
    { x: -4.75, width: 2.9, sill: 1.31, height: 1.13, type: 'window' },
    { x: -0.86, width: 1.48, sill: 0, height: 2.29, type: 'door' },
    { x: 2.69, width: 2.4, sill: 1.31, height: 1.13, type: 'window' },
    { x: 6.1, width: 1.25, sill: 1.75, height: 0.65, type: 'louver' },
    { x: 9.2, width: 1.45, sill: 0, height: 2.24, type: 'door' },
  ])
  pitchedRoof(box, 24, 10, 3.84, 1.22, '#b7bda6', '#d5dbcd')
  box('concrete', 0, -0.13, -6, 24.2, 0.26, 1.83, '#b6b4a2')
  for (const x of [-0.86, 9.2]) {
    step(box, x, -6.94, 1.9)
    box('warehouseRoof', x, 2.81, -5.57, 2.35, 0.13, 1.64, '#b9c2b2', -0.09)
    for (const dx of [-0.9, 0.9]) box('steel', x + dx, 2.59, -5.22, 0.082, 0.51, 0.09, '#c9cebf', 0.45)
  }
  box('paintedSteel', -6.5, 1.04, 5.39, 1.75, 1.13, 0.78, '#b8c8c2')
  box('steel', -6.5, 0.44, 5.35, 1.91, 0.1, 0.92, '#a5a9a0')
}

function utilityArea(parts: SitePart[], labels: ServiceLabel[]) {
  const { x, z, w, d } = UTILITY_YARD
  const base = groundFooting(parts, x, z, w, d, APRON_HEIGHT_OFFSET)
  const box = builder(parts, x, base, z)
  box('concrete', 1, 0.18, 0.98, 4.2, 0.36, 4.41, '#bcb8a5')
  box('paintedSteel', 1, 1.68, 0.98, 3.34, 2.7, 3.34, '#a9b6a3', 0, 'cylinder')
  box('steel', 1, 3.05, 0.98, 3.46, 0.12, 3.46, '#aebcb3', 0, 'cylinder')
  box('steel', 1.92, 3.21, 1.13, 0.57, 0.25, 0.57, '#9daea9', 0, 'cylinder')
  box('steel', -0.95, 0.94, 0.98, 0.21, 1.82, 0.21, '#aab5ac', 0, 'cylinder')
  box('steel', -0.67, 1.73, 0.98, 0.21, 0.64, 0.21, '#aab5ac', 0, 'cylinder')
  box('steel', -0.76, 0.3, -0.27, 0.16, 2.4, 0.16, '#aab5ac', Math.PI / 2, 'cylinder')
  box('warehouseDoor', -3, 1.14, 2.65, 1.69, 2.28, 0.91, '#adbdac')
  box('stripe', -3, 1.48, 2.177, 0.34, 0.33, 0.025, '#c9c28c')
  box('paintedSteel', -1.9, 0.48, -2.8, 1.64, 0.97, 0.95, '#ab8770')
  box('darkSteel', -1.9, 1.01, -2.8, 1.78, 0.12, 1.04, '#bbc2ab', -0.077)
  for (const xx of [-4.37, 4.37]) for (const zz of [-4.6, 4.7]) box('paintedSteel', xx, 0.9, zz, 0.14, 1.84, 0.14, '#b9c3ae')
  for (const y of [0.55, 1.21]) {
    box('steel', 0, y, 4.7, 8.78, 0.085, 0.09, '#afbaae')
    box('steel', 4.37, y, 0.05, 0.09, 0.085, 9.35, '#afbaae')
  }
  box('steel', -3.55, 1.09, -4.59, 0.126, 2.17, 0.12, '#c1c4aa')
  label(labels, box, 'utilities', [-3.55, 1.96, -4.66], [x, base, z], 1.19, 0.32)
  box('darkSteel', 3, 0.014, 2.7, 0.76, 0.043, 0.91, '#a4aa9c')
  for (let i = 0; i < 7; i++) box('steel', 2.67 + i * 0.11, 0.046, 2.7, 0.051, 0.036, 0.91, '#b9bfad')
}

export function harborServiceLayout() {
  const parts: SitePart[] = []
  const labels: ServiceLabel[] = []
  for (const building of SERVICE_BUILDINGS) {
    const { x, z, w, d } = building
    const base = groundFooting(parts, x, z, w + 1, d + 1, APRON_HEIGHT_OFFSET)
    const box = builder(parts, x, base, z)
    const world = [x, base, z] as const
    if (building.name === 'gate office') {
      gateOffice(box, (dx, dz) => getTerrainHeight(x + dx, z + dz) + APRON_HEIGHT_OFFSET - base)
      label(labels, box, 'gate', [-2.8, 2.95, -3.56], world, 3.46, 0.5)
    } else if (building.name === 'mess hall') {
      messHall(box)
      label(labels, box, 'mess', [-0.9, 3.51, -5.57], world, 3.9, 0.56)
    } else if (building.name === 'repair bay') {
      workshop(box)
      label(labels, box, 'repair', [-5.12, 6.73, -7.71], world, 5.86, 0.67)
    } else {
      accommodation(box)
      label(labels, box, 'quarters', [-0.86, 3.14, -5.06], world, 3.83, 0.49)
      label(labels, box, 'washroom', [9.2, 3.1, -5.06], world, 2.52, 0.42)
    }
  }
  utilityArea(parts, labels)
  // The rack and shallow grated channels sit on the same sampled apron.
  for (const [i, x] of [-3110, -3113.2].entries()) {
    const y = getTerrainHeight(x, 4403) + APRON_HEIGHT_OFFSET
    const box = builder(parts, x, y, 4403)
    box('paintedSteel', 0, 0.71, 0, 2.55, 1.42, 1.65, i ? '#a7b68b' : '#bf9879')
    box('darkSteel', 0, 1.48, 0, 2.68, 0.13, 1.81, '#acae99', 0.057)
    for (const foot of [-0.96, 0.96]) box('steel', foot, 0.07, 0, 0.18, 0.16, 1.54, '#949484')
  }
  const [rackX, rackZ] = APRON_DRAINS.rack
  const rack = builder(parts, rackX, getTerrainHeight(rackX, rackZ) + APRON_HEIGHT_OFFSET, rackZ)
  rack('serviceRubber', -2.13, 0.123, -0.13, 0.92, 0.97, 0.92, '#b3b0a6', 0, 'tire')
  rack('serviceRubber', -2.12, 0.376, -0.14, 0.92, 0.97, 0.92, '#b3b0a6', 0, 'tire')
  rack('darkSteel', 0, 0.096, -0.28, 2.38, 0.18, 1.31, '#a8a191')
  for (const [dx, dz] of [
    [-0.76, -0.43],
    [0.73, -0.38],
    [0, 0.08],
  ] as const) {
    rack('paintedSteel', dx, 0.64, dz, 0.63, 0.92, 0.63, dx < 0 ? '#b5b48d' : '#bb8d70', 0, 'drum')
  }
  for (const [centerX, z, width] of [
    [-3086.6, 4401.4, 3.5],
    [-3098.8, 4406.03, 7.2],
  ] as const) {
    for (let x = centerX - width * 0.5; x < centerX + width * 0.5; x += 0.17) {
      const y = getTerrainHeight(x, z) + APRON_HEIGHT_OFFSET
      parts.push({ finish: 'darkSteel', position: [x, y + 0.03, z], size: [0.164, 0.065, 0.73] })
      parts.push({ finish: 'steel', position: [x, y + 0.074, z], size: [0.072, 0.027, 0.73], color: '#b8b7a2' })
    }
  }
  return { parts, labels }
}
