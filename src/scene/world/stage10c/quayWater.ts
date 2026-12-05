import type { XZPoint } from '../worldData'

import { HARBOR_FEATURES } from '../stage2/stage2Data'

const contactWidth = 12
const vec = ([x, z]: XZPoint) => `vec2(${x.toFixed(1)},${z.toFixed(1)})`

const quayEdges = [...HARBOR_FEATURES.piers, ...HARBOR_FEATURES.jetties].map(({ points }) => {
  const low: XZPoint = [Math.min(...points.map(([x]) => x)) - contactWidth, Math.min(...points.map(([, z]) => z)) - contactWidth]
  const high: XZPoint = [Math.max(...points.map(([x]) => x)) + contactWidth, Math.max(...points.map(([, z]) => z)) + contactWidth]
  const segments = points.map((p, i) => `d = min(d, quayDistance(p, ${vec(p)}, ${vec(points[(i + 1) % points.length]!)}));`)
  return `if (all(greaterThan(p,${vec(low)})) && all(lessThan(p,${vec(high)}))) { ${segments.join('\n')} }`
})

export const QUAY_WATER_GLSL = /* glsl */ `
  float quayDistance(vec2 p, vec2 a, vec2 b) {
    vec2 edge = b-a;
    return length(p-a-edge * clamp(dot(p-a,edge)/dot(edge,edge),0.,1.));
  }
  float quayContact(vec2 p) {
    float d = ${contactWidth.toFixed(1)};
    ${quayEdges.join('\n')}
    return 1. - smoothstep(.10,${contactWidth.toFixed(1)},d);
  }
`
