import { Color, Matrix4, Vector3 } from 'three'

import { landingCoastZ } from '../landing/landingTerrain'
import { fitLandscapeBase } from '../landscape/groundFit'
import { createRockGeometry } from '../landscape/landscapeGeometry'
import { createExistingLandscapeEnvelopes, isNewLandscapeAllowed } from '../landscape/landscapeReservations'
import { createDeterministicRandom } from '../stage2/environment/seededLayout'
import { intersectsReservation } from '../stage4c/spatialReservations'

const SAND_MARGIN_POCKETS = [
  [4201, 4227],
  [4398, 4445],
  [5312, 5344],
  [5550, 5586],
] as const

export function createFrontagePebbles() {
  const shape = createRockGeometry(3)
  const random = createDeterministicRandom('ash-harbor-frontage-pebbles')
  const existing = createExistingLandscapeEnvelopes()
  const matrices: Matrix4[] = []
  const colors: Color[] = []
  for (const [minX, maxX] of SAND_MARGIN_POCKETS) {
    const first = matrices.length
    for (let attempt = 0; attempt < 45 && matrices.length < first + 13; attempt++) {
      const x = minX + (maxX - minX) * random()
      const cross = 9 + 28 * random() ** 2
      const z = landingCoastZ(x) + cross
      const scale = 0.18 + 0.71 * random() ** 2
      const radius = scale * 1.12
      if (!isNewLandscapeAllowed(x, z, radius) || existing.some((r) => intersectsReservation(x, z, radius, r))) continue
      const base = new Matrix4()
        .makeRotationY(random() * 2 * Math.PI)
        .scale(new Vector3(scale, scale * 0.46, scale * 0.64))
        .setPosition(x, 0, z)
      const fitted = fitLandscapeBase(shape, base, 0.014)
      if (Math.hypot(fitted.slopeX, fitted.slopeZ) > 0.75) continue
      matrices.push(fitted.matrix)
      colors.push(new Color(random() < 0.68 ? '#99816a' : '#686a59').multiplyScalar(0.7 + random() * 0.37))
    }
  }
  return { shape, matrices, colors }
}
