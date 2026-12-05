import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'

import { simulationStore } from '@/simulation/store'

import type { Stage2Materials } from '../stage2/stage2Materials'

import { SparseTrees } from '../landscape/SparseTrees'
import { RoadsideDetail } from '../stage8a/RoadsideDetail'
import { createSignAtlas } from '../stage8a/signAtlas'
import { fuelBlastAge } from '../stage8c/fuelBlast'
import { FuelResponseVegetation } from '../stage8c/FuelResponseVegetation'
import { ServiceEnvironment } from '../stage10a/ServiceEnvironment'
import { LandingFrontage } from '../stage10c/LandingFrontage'
import { EasternSurf } from './EasternSurf'
import { localMotionTime, type MotionClock } from './motionClock'
import { RoadsideDust } from './RoadsideDust'

export function LocalEnvironmentMotion({ materials }: { materials: Stage2Materials }) {
  const signTexture = useMemo(() => createSignAtlas(), [])
  useEffect(() => () => signTexture.dispose(), [signTexture])
  const clocks = useMemo(() => {
    const time = simulationStore.getState().timeSeconds
    return { wind: { value: localMotionTime(time) }, blast: { value: fuelBlastAge(time) } }
  }, [])
  const clockRef = useRef<{ wind: MotionClock; blast: MotionClock }>(null)
  useLayoutEffect(() => {
    clockRef.current = clocks
  }, [clocks])
  useFrame(() => {
    if (!clockRef.current) return
    const time = simulationStore.getState().timeSeconds
    clockRef.current.wind.value = localMotionTime(time)
    clockRef.current.blast.value = fuelBlastAge(time)
  })
  return (
    <>
      <SparseTrees clock={clocks.wind} />
      <RoadsideDetail clock={clocks.wind} signTexture={signTexture} />
      <ServiceEnvironment materials={materials} clock={clocks.wind} signTexture={signTexture} />
      <EasternSurf clock={clocks.wind} />
      <LandingFrontage />
      <RoadsideDust clock={clocks.wind} />
      <FuelResponseVegetation windClock={clocks.wind} blastClock={clocks.blast} />
    </>
  )
}
