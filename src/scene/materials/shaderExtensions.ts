import type { Material } from 'three'

/** Preserve the existing finish and share programs for identical extensions. */
export function extendMaterialShader<T extends Pick<Material, 'onBeforeCompile' | 'customProgramCacheKey'>>(material: T, extensionKey: string, apply: Material['onBeforeCompile']) {
  const compile = material.onBeforeCompile.bind(material)
  const baseKey = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    apply(shader, renderer)
  }
  material.customProgramCacheKey = () => baseKey + '/' + extensionKey
  return material
}

/** Append in installation order so finish variables remain in scope for wear. */
export function addShaderCode(source: string, chunk: string, code: string) {
  const marker = '/* cinderfront:' + chunk + ' */'
  if (source.includes(marker)) return source.replace(marker, code + '\n' + marker)
  const include = '#include <' + chunk + '>'
  return source.replace(include, include + '\n' + code + '\n' + marker)
}
