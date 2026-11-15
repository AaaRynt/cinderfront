import { DoubleSide, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, ShaderLib, SRGBColorSpace } from 'three'
import { describe, expect, it, vi } from 'vitest'

import { createStage2Materials } from '../world/stage2/stage2Materials'
import { SurfaceMaterial } from './SurfaceMaterial'
import { retainSurfaceTextures, STENCIL_LAYER, SURFACE_LAYERS, surfaceTextures } from './surfaceTextures'

type Compile = Parameters<SurfaceMaterial['onBeforeCompile']>[0]

function compile(material: SurfaceMaterial) {
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as Compile
  material.onBeforeCompile(shader)
  return shader
}

describe('shared procedural surface finishes', () => {
  it('shares two bounded, tileable arrays with distinct color and property layers', () => {
    const { color, relief } = surfaceTextures()
    expect(surfaceTextures().color).toBe(color)
    expect(surfaceTextures().relief).toBe(relief)
    expect(color.colorSpace).toBe(SRGBColorSpace)
    expect(relief.colorSpace).toBe(NoColorSpace)
    for (const texture of [color, relief]) {
      const { data, depth } = texture.image
      expect(texture.image.width).toBe(128)
      expect(texture.image.height).toBe(128)
      expect(data?.byteLength).toBe(128 * 128 * depth * 4)
      expect(texture.wrapS).toBe(RepeatWrapping)
      expect(texture.wrapT).toBe(RepeatWrapping)
      expect(texture.minFilter).toBe(LinearMipmapLinearFilter)
      expect(texture.generateMipmaps).toBe(true)
    }
    expect(color.image.depth).toBe(STENCIL_LAYER + 1)
    expect(relief.image.depth).toBe(STENCIL_LAYER)
    const bytes = 128 * 128 * 4
    const layers = [SURFACE_LAYERS.armor, SURFACE_LAYERS.concrete, SURFACE_LAYERS.rubber]
    const colorData = color.image.data
    const reliefData = relief.image.data
    if (!colorData || !reliefData) throw new Error('Surface textures are missing their generated data')
    expect(new Set(layers.map((layer) => colorData.slice(layer * bytes, (layer + 1) * bytes).join(','))).size).toBe(3)
    const alpha = (layer: number) => reliefData.slice(layer * bytes, (layer + 1) * bytes).filter((_value, index) => index % 4 === 3)
    expect(alpha(SURFACE_LAYERS.armor).some((amount) => amount > 16)).toBe(true)
    expect(alpha(SURFACE_LAYERS.concrete).every((amount) => amount === 0)).toBe(true)
  })

  it('preserves the shared paint, mapping and ordinary material flags when a vessel material is cloned', () => {
    const paint = new SurfaceMaterial('marine', { color: '#829096', roughness: 0.74, side: DoubleSide }, { waterline: 0.2, meters: [19.2, 8] })
    const clone = paint.clone()
    clone.transparent = true
    clone.opacity = 0.67
    const original = compile(paint)
    const compiled = compile(clone)
    expect(clone).toBeInstanceOf(SurfaceMaterial)
    expect(clone.color.equals(paint.color)).toBe(true)
    expect(clone.displacementMap).toBeNull()
    expect(paint.opacity).toBe(1)
    expect(clone.customProgramCacheKey()).toBe(paint.customProgramCacheKey())
    expect(compiled.uniforms.uFinishColor!.value).toBe(original.uniforms.uFinishColor!.value)
    expect(compiled.uniforms.uFinishRelief!.value).toBe(original.uniforms.uFinishRelief!.value)
    expect(compiled.uniforms.uFinishLayer!.value).toBe(SURFACE_LAYERS.marine)
    expect(compiled.uniforms.uFinishWaterline!.value).toBe(0.2)
    expect(compiled.vertexShader).toContain('finishBasis *= mat3(instanceMatrix)')
    expect(compiled.fragmentShader).toContain('metalnessFactor = mix')
    expect(compiled.fragmentShader).toContain('normal = finishNormal')
    expect(new SurfaceMaterial('glass').transparent).toBe(false)
    paint.dispose()
    clone.dispose()
  })

  it('selects different numbered stencil cells over one shared cylindrical paint layer', () => {
    const materials = createStage2Materials()
    const tank = compile(materials.fuel_tank_02)
    const firewater = compile(materials['fuel-firewater-tank'])
    expect(tank.uniforms.uFinishCylinder!.value).toBe(1)
    expect(tank.uniforms.uFinishStencil!.value).toBe(1)
    expect(firewater.uniforms.uFinishStencil!.value).toBe(8)
    expect(tank.uniforms.uFinishLayer!.value).toBe(firewater.uniforms.uFinishLayer!.value)
    expect(tank.uniforms.uFinishColor!.value).toBe(firewater.uniforms.uFinishColor!.value)
    for (const material of Object.values(materials)) material.dispose()
  })

  it('releases the shared GPU textures with the last viewer and retains the finite CPU templates', () => {
    const { color, relief } = surfaceTextures()
    const disposals = [vi.spyOn(color, 'dispose'), vi.spyOn(relief, 'dispose')]
    const releaseFirst = retainSurfaceTextures()
    const releaseSecond = retainSurfaceTextures()
    releaseFirst()
    disposals.forEach((dispose) => expect(dispose).not.toHaveBeenCalled())
    releaseSecond()
    disposals.forEach((dispose) => expect(dispose).toHaveBeenCalledTimes(1))
    const material = new SurfaceMaterial('concrete')
    const compileAfterUnmount = compile(material)
    expect(compileAfterUnmount.uniforms.uFinishColor!.value).toBe(color)
    expect(compileAfterUnmount.uniforms.uFinishRelief!.value).toBe(relief)
    material.dispose()
    disposals.forEach((dispose) => dispose.mockRestore())
  })
})
