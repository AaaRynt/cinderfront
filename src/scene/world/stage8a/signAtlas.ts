import { CanvasTexture, SRGBColorSpace } from 'three'

import { createDeterministicRandom } from '../stage2/environment/seededLayout'

const labels = {
  gate: ['SERVICE GATE', '#405852', '#ede5c8'],
  mess: ['MESS HALL', '#555b47', '#f5e3ba'],
  repair: ['REPAIR BAYS', '#465b60', '#f3e8c9'],
  quarters: ['QUARTERS', '#496154', '#efe7d2'],
  washroom: ['WASHROOM', '#516a66', '#eae8d3'],
  utilities: ['WATER / POWER', '#5d6253', '#f1e8c5'],
  junction: ['←  SERVICE YARD', '#546854', '#f3e8c9'],
  wash: ['DRY WASH  →', '#a48851', '#281f10'],
} as const
export type SignLabel = keyof typeof labels
const keys = Object.keys(labels) as SignLabel[]

export function serviceSignUv(label: SignLabel) {
  const y = 512 + keys.indexOf(label) * 64
  return [8 / 512, 1 - (y + 59) / 1024, 504 / 512, 1 - (y + 5) / 1024] as const
}

/** Route and courtyard signs share one seeded opaque enamel atlas. */
export function createSignAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  const random = createDeterministicRandom('8a:sign-wear')

  function plate(y: number, base: string, ink: string, heading: string, footer: string, straight = false) {
    ctx.fillStyle = base
    ctx.fillRect(0, y, 512, 256)
    ctx.strokeStyle = ink
    ctx.lineWidth = 6
    ctx.strokeRect(15, y + 15, 482, 226)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.font = straight ? 'bold 102px Arial' : 'bold 76px Arial'
    ctx.fillText(heading, 42, y + 126, 426)
    ctx.font = 'bold 35px Arial'
    ctx.fillText(footer, 42, y + 197, 325)
    ctx.save()
    ctx.translate(420, y + 173)
    if (straight) ctx.rotate(-Math.PI / 2)
    ctx.beginPath()
    ctx.moveTo(-31, -23)
    ctx.lineTo(3, 0)
    ctx.lineTo(-31, 24)
    ctx.lineTo(-6, 24)
    ctx.lineTo(31, 0)
    ctx.lineTo(-6, -23)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    for (let i = 0; i < 440; i++) {
      const x = random() * 512
      const row = random() * 256
      const edge = x < 27 || x > 485 || row < 24 || row > 232
      const chip = edge ? 2 + random() * 8 : 1 + random() * 3
      ctx.fillStyle = i % 3 ? '#724f37' : '#ccc1a0'
      ctx.globalAlpha = edge ? 0.62 : 0.23
      ctx.fillRect(x, y + row, chip * 1.3, Math.min(chip, 256 - row))
    }
    ctx.globalAlpha = 1
    for (const x of [28, 484]) {
      for (const row of [28, 228]) {
        ctx.fillStyle = '#7c725f'
        ctx.beginPath()
        ctx.arc(x, y + row, 5, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  plate(0, '#c2a265', '#302f27', 'WASH RD', 'INSPECTION')
  plate(256, '#778985', '#f1e8c5', 'E-2', 'INLAND', true)
  for (const [index, id] of keys.entries()) {
    const y = 512 + index * 64
    const [line, back, ink] = labels[id]
    ctx.fillStyle = back
    ctx.fillRect(0, y, 512, 64)
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.4
    ctx.strokeRect(13, y + 8, 486, 48)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 38px Arial'
    ctx.fillStyle = ink
    ctx.fillText(line, 256, y + 33, 443)
    for (let i = 0; i < 43; i++) {
      ctx.globalAlpha = 0.19
      ctx.fillStyle = i % 3 ? '#e3d1a6' : '#403c2f'
      ctx.fillRect(random() * 512, y + 4 + random() * 53, 1 + random() * 4, 1 + random() * 1.8)
    }
    ctx.globalAlpha = 1
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
