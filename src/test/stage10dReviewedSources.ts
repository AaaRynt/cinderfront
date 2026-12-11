import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

/** Only the reviewed presentation mounts can project to the 10C source. */
export const STAGE10D_REVIEWED_SOURCES: Readonly<Record<string, string>> = {
  'src/scene/BattlefieldScene.tsx': '347290c458bb0dacd76aa1bb7c610841619a547fdcf26ca7b81ba76725e26ce6',
  'src/scene/world/WorldShell.tsx': '845fa3d2f7927307eb8a32e3cb05edec65cdefa8720f0681885b9ceb6ecbe819',
  'src/scene/world/stage2/BeachheadEnvironment.tsx': '938ddfce012c66352e8e73a6728f861081141f3770c796504de2ee6ca627f8da',
  'src/scene/world/stage2/IndustrialDistrict.tsx': 'e3c76da94a573132745b648ac9b3b19bf6721cefa8b2f1b870da7d7a6dc6f463',
  'src/scene/world/stage2/RadarHillEnvironment.tsx': 'b6dd9f33d619ba2b369bd3d47f3ec7cd1fe7d7eb4ba24734aeff255440a1d076',
}

const historical = new Map<string, Buffer>()

export function beforeStage11aSource(path: string): Buffer {
  const source = readFileSync(path)
  if (path === 'src/AppReadiness.test.tsx') {
    return Buffer.from(source.toString('utf8').replace("expect(screen.getByRole('slider', { name: 'Seek simulation time' })).toBeDisabled()", "expect(screen.getByRole('slider')).toBeDisabled()"))
  }
  if (path !== 'src/scene/BattlefieldScene.tsx') return source
  // The optional, mesh-free listener is the only later change to this mount.
  return Buffer.from(source.toString('utf8').replace("import { ViewerAudioListener } from './camera/ViewerAudioListener'\n", '').replace('        <ViewerAudioListener />\n', ''))
}

export function beforeStage10dSource(path: string): Buffer {
  const source = beforeStage11aSource(path)
  const approved = STAGE10D_REVIEWED_SOURCES[path]
  if (!approved || createHash('sha256').update(source).digest('hex') !== approved) return source
  let earlier = historical.get(path)
  if (!earlier) {
    earlier = execFileSync('git', ['show', '8389209:' + path])
    historical.set(path, earlier)
  }
  return earlier
}
