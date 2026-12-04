import { BoxGeometry, BufferGeometry, ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** A pressed body, rolled chimes, two ribs and the raised fill and vent caps. */
export function drumGeometry() {
  const profile = [
    [0, -0.5],
    [0.42, -0.5],
    [0.49, -0.49],
    [0.49, -0.45],
    [0.456, -0.429],
    [0.456, -0.242],
    [0.5, -0.224],
    [0.5, -0.181],
    [0.456, -0.164],
    [0.456, 0.137],
    [0.498, 0.158],
    [0.498, 0.199],
    [0.456, 0.218],
    [0.456, 0.407],
    [0.49, 0.43],
    [0.49, 0.482],
    [0.463, 0.488],
    [0.415, 0.467],
    [0, 0.467],
  ]
  const shell = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    14,
  )
  const caps = [new BoxGeometry(0.128, 0.033, 0.116).rotateY(0.33).translate(0.231, 0.483, 0), new BoxGeometry(0.092, 0.026, 0.088).translate(-0.173, 0.479, 0.096)]
  const result = mergeGeometries([shell, ...caps])!
  shell.dispose()
  caps.forEach((part) => part.dispose())
  return result
}

/** Closed sidewalls and a separate inner bead profile preserve the open center. */
export function usedTireGeometry() {
  const profile = [
    [0.306, -0.075],
    [0.347, -0.126],
    [0.415, -0.133],
    [0.454, -0.109],
    [0.475, -0.078],
    [0.475, 0.074],
    [0.448, 0.104],
    [0.412, 0.125],
    [0.349, 0.124],
    [0.306, 0.086],
    [0.301, 0.038],
    [0.301, -0.04],
    [0.306, -0.075],
  ]
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    24,
  )
}

function prism(outline: readonly (readonly [number, number])[]) {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
  return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2)
}

export function barrierGeometry(): BufferGeometry {
  return prism([
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.46, -0.27],
    [0.24, 0.23],
    [0.21, 0.5],
    [-0.21, 0.5],
    [-0.24, 0.23],
    [-0.46, -0.27],
  ])
}

export function gableGeometry() {
  return prism([
    [-0.5, -0.5],
    [0.5, -0.5],
    [0, 0.5],
  ])
}

/** An exposed threshold with two broken corners and a spalled front lip. */
export function chippedThresholdGeometry(): BufferGeometry {
  const outline = new Shape([
    new Vector2(-0.5, -0.37),
    new Vector2(-0.476, -0.5),
    new Vector2(-0.39, -0.5),
    new Vector2(-0.37, -0.37),
    new Vector2(-0.289, -0.455),
    new Vector2(-0.279, -0.5),
    new Vector2(0.283, -0.5),
    new Vector2(0.292, -0.44),
    new Vector2(0.326, -0.5),
    new Vector2(0.48, -0.5),
    new Vector2(0.5, -0.31),
    new Vector2(0.5, 0.5),
    new Vector2(-0.5, 0.5),
  ])
  return new ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateX(Math.PI / 2)
}
