import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

import { beforeStage10dSource } from './stage10dReviewedSources'

/** The dawn presentation pass can project reviewed bytes back to Stage 10B.
 * Changes outside this exact list keep flowing through the historical audit. */
export const STAGE10C_REVIEWED_SOURCES: Readonly<Record<string, string>> = {
  'src/scene/BattlefieldScene.tsx': 'e65a6523c36f5cb5ce556f36dddea2b5b25b6c88b3404c069b0bd9e478eda7b7',
  'src/scene/camera/FocusedSun.tsx': '1f6078b4d81c2afc6bf38daa0b9c9200bc457265ba88794cbed2fea8f2187440',
  'src/scene/effects/stage3/softParticles.ts': '73a003342f114515053e8737558bb66fe901930c433d75c6b24e80e19b4cd5b1',
  'src/scene/world/stage10a/CreekWater.tsx': '06b894fedf7078f756c4c1cc040594c36e103323de04a208eadd819433190466',
  'src/scene/world/stage10a/siteWear.ts': '9359eab5ac588d8dcab1275fe04812106be55b7300967d41e3d79b4315e03623',
  'src/scene/world/stage2/stage2Materials.ts': '6297116a75ab64ae151caf3b6dde22e2bb06abac1b38ee3a0da8a6c7276ecf23',
  'src/scene/world/stage4c/CoastalWater.tsx': '4f08b1da21fff59b8124dc9f70d1ff0baf70d30728ebdd369336b9dd6425e69e',
  'src/scene/world/stage8b/EasternSurf.tsx': '6f4de58a11497e86a4dfe1feee23033e31fdb39de3c31067486cf4b6fdeb4693',
  'src/scene/world/stage8b/LocalEnvironmentMotion.tsx': '44670e6936cc7d6159ade6ce3f048cce15b636639e0987b05972891b1cb19ffc',
  'src/scene/world/stage8b/surf.ts': '326c43abb888e806614fbb806fd34f4a69868fe4a3d928c0cc3929e5be014bd5',
}

const referenceSources = new Map<string, Buffer>()

export function beforeStage10cSource(path: string): Buffer {
  const source = beforeStage10dSource(path)
  const approved = STAGE10C_REVIEWED_SOURCES[path]
  if (!approved || createHash('sha256').update(source).digest('hex') !== approved) return source
  let historical = referenceSources.get(path)
  if (!historical) {
    historical = execFileSync('git', ['show', '5e7dfc1:' + path])
    referenceSources.set(path, historical)
  }
  return historical
}
