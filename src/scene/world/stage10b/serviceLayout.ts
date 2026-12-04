import type { XZPoint } from '../worldData'

export const APRON_HEIGHT_OFFSET = 0.24
export const ACCOMMODATION = { x: -3068, z: 4467, w: 24, d: 10 }
export const UTILITY_YARD = { x: -3049, z: 4462, w: 10, d: 11 }

export const APRON_DRAINS = {
  rack: [-3086.6, 4405.2],
  repair: [-3098.8, 4406.15],
  utility: [-3046, 4464.7],
} as const satisfies Record<string, XZPoint>

// Gravel from the turnout ends at the concrete threshold. Paving connects
// the gate, three front entrances, the accommodation and the utility pad.
export const SERVICE_WALKS = [
  [
    [-3038, 4427],
    [-3048, 4423],
    [-3070, 4424],
    [-3093, 4403],
  ],
  [
    [-3048, 4423],
    [-3049, 4436],
    [-3051, 4456],
    [-3069, 4458],
    [-3069, 4461],
  ],
  [
    [-3051, 4456],
    [-3049, 4458],
  ],
] as const satisfies readonly (readonly XZPoint[])[]
