import type { Group, Object3D, PerspectiveCamera } from 'three'

import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Box3, MathUtils } from 'three'

type SceneryRange = { object: Object3D; distance: number; absolute?: boolean; shadowDistance?: number }

const referenceField = Math.tan(MathUtils.degToRad(43 / 2))

export function useSceneryRanges(layout: (root: Group) => readonly SceneryRange[]) {
  const group = useRef<Group>(null)
  const ranges = useRef<(SceneryRange & { bounds: Box3 })[]>([])
  useLayoutEffect(() => {
    if (group.current) ranges.current = layout(group.current).map((range) => ({ ...range, bounds: new Box3().setFromObject(range.object) }))
  }, [layout])
  useFrame(({ camera, size }) => {
    const field = Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).getEffectiveFOV() * 0.5))
    const scale = (size.height / 720) * (referenceField / field)
    for (const { object, bounds, absolute, distance, shadowDistance } of ranges.current) {
      const fromCamera = bounds.distanceToPoint(camera.position)
      // oxlint-disable-next-line react/immutability -- This is a mounted Three object updated by the renderer's frame loop.
      object.visible = fromCamera < distance * (absolute ? 1 : scale)
      if (shadowDistance !== undefined) object.castShadow = fromCamera < shadowDistance * scale
    }
  })
  return group
}
