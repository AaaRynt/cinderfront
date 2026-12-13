import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App'
import { useCameraStore } from './scene/camera/cameraStore'
import { readinessStore } from './scene/readiness/readinessStore'
import { deriveRuntimeWorldState, simulationStore } from './simulation'

vi.mock('./scene/BattlefieldScene', () => ({ BattlefieldScene: () => null }))

beforeAll(() => {
  deriveRuntimeWorldState(0)
})
beforeAll(() => {
  deriveRuntimeWorldState(188)
})
beforeEach(() => {
  readinessStore.setState({ phase: 'ready' })
  simulationStore.getState().restart()
  simulationStore.getState().setSpeed(1)
  useCameraStore.getState().requestPreset('overview')
})
afterEach(cleanup)

const clock = simulationStore.getState
const camera = useCameraStore.getState
const opener = () => screen.getByRole('button', { name: 'Map & events' })
const panelName = { name: 'Map & events' }

async function openPanel() {
  fireEvent.click(opener())
  return within(await screen.findByRole('complementary', panelName))
}

describe('observation HUD navigation', () => {
  it('browses during playback, then cuts to a place at the same time and speed', async () => {
    clock().seek(53.25)
    clock().setSpeed(2)
    clock().play()
    camera().enableGuide(53.25)
    render(<App />)
    const before = clock()
    const request = camera().requestId
    const panel = await openPanel()
    expect(clock()).toBe(before)
    expect(camera().requestId).toBe(request)
    fireEvent.click(within(panel.getByRole('group', { name: 'Map destinations' })).getByRole('button', { name: 'West Bluff Creek' }))
    expect(camera()).toMatchObject({ preset: 'west-bluff-creek', requestId: request + 1, guidedCue: null })
    expect(clock()).toBe(before)
    fireEvent.click(panel.getByRole('button', { name: 'Close map and events' }))
    expect(opener()).toHaveFocus()
    expect(screen.queryByRole('complementary', panelName)).toBeNull()
  })

  it('zooms, pans and fits the chart while preserving the guide and transport', async () => {
    clock().seek(53)
    clock().play()
    camera().enableGuide(53)
    render(<App />)
    const panel = await openPanel()
    const chart = panel.getByRole('region', { name: 'Ash Harbor chart' })
    const svg = panel.getByRole('img', { name: 'Ash Harbor map, north up' })
    const startClock = clock()
    const startCamera = camera()
    const fit = panel.getByRole('button', { name: 'Fit map' })
    expect(fit).toBeDisabled()
    fireEvent.click(panel.getByRole('button', { name: 'Zoom in map' }))
    expect(svg).toHaveAttribute('viewBox', '450 330 700 500')
    expect(panel.getByRole('img', { name: 'Scale 500 metres' })).toBeInTheDocument()
    expect(panel.getByText(/Outside view · Underway/)).toBeInTheDocument()
    const pins = within(panel.getByRole('group', { name: 'Map destinations' }))
    expect(pins.queryByRole('button', { name: 'Offshore' })).toBeNull()
    fireEvent.keyDown(chart, { key: 'ArrowRight', code: 'ArrowRight' })
    expect(svg).toHaveAttribute('viewBox', '590 330 700 500')
    fireEvent.click(fit)
    expect(svg).toHaveAttribute('viewBox', '100 80 1400 1000')
    expect(clock()).toBe(startClock)
    expect(camera()).toBe(startCamera)

    fireEvent.click(panel.getByRole('button', { name: 'Zoom in map' }))
    fireEvent.click(panel.getByText('Destinations', { selector: 'summary' }))
    const places = within(panel.getByRole('group', { name: 'Destination list' }))
    fireEvent.click(places.getByRole('button', { name: 'Offshore' }))
    expect(clock()).toBe(startClock)
    expect(camera()).toMatchObject({ preset: 'wasp', guidedCue: null })
  })

  it('previews the exact event in manual view and preserves the camera for a location-free preview', async () => {
    clock().seek(144)
    clock().play()
    camera().enableGuide(144)
    render(<App />)
    const panel = await openPanel()
    fireEvent.click(panel.getByRole('button', { name: 'Events' }))
    const search = panel.getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'cascade' } })
    const fuel = panel.getByRole('button', { name: /Preview Central fuel-storage cascade/ })
    const reset = clock().transientResetVersion
    fireEvent.click(fuel)
    expect(clock()).toMatchObject({ timeSeconds: 92, isPlaying: false, transientResetVersion: reset + 1 })
    expect(camera()).toMatchObject({ preset: 'fuel-shock', guidedCue: null })
    expect(fuel).toHaveAttribute('aria-current', 'true')
    expect(panel.getByText(/Preview paused at T\+01:32/)).toBeInTheDocument()
    fireEvent.click(panel.getByRole('button', { name: 'Show on map' }))
    expect(panel.getByText('Historical position · Fuel storage central bund')).toBeInTheDocument()
    const map = () => screen.getByRole('img', { name: 'Ash Harbor map, north up' })
    expect(map().querySelector('[data-map-event="fuel_storage_cascade"]')).toBeTruthy()
    expect(Number(map().getAttribute('viewBox')?.split(' ')[2])).toBeCloseTo(1400 / 3)
    expect(panel.getByRole('button', { name: 'Map' })).toHaveFocus()
    fireEvent.click(panel.getByRole('button', { name: 'Events' }))
    fireEvent.click(panel.getByRole('button', { name: 'Clear event search' }))
    expect(panel.getByRole('searchbox')).toHaveFocus()
    const request = camera().requestId
    fireEvent.click(panel.getByRole('button', { name: /Preview Scripted phase complete/ }))
    expect(clock()).toMatchObject({ timeSeconds: 180, isPlaying: false })
    expect(camera()).toMatchObject({ requestId: request, preset: 'fuel-shock' })
    expect(panel.getByText(/T\+03:00 · Aftermath/)).toBeInTheDocument()
    fireEvent.click(panel.getByRole('button', { name: 'Show on map' }))
    expect(panel.getByText('No single map position')).toBeInTheDocument()
    expect(map()).toHaveAttribute('viewBox', '100 80 1400 1000')
  })

  it('focuses the current timeline entry without a seek, tracks reached state and returns focus', async () => {
    clock().seek(155)
    render(<App />)
    const current = screen.getByRole('button', { name: /LCAC 01 beached.*find in Map/ })
    const before = clock()
    fireEvent.click(current)
    const panel = within(await screen.findByRole('complementary', panelName))
    const row = panel.getByRole('button', { name: /Preview LCAC 01 beached/ })
    expect(row).toHaveFocus()
    expect(row.closest('li')).toHaveAttribute('data-reached', 'true')
    expect(clock()).toBe(before)
    act(() => clock().seek(52))
    expect(row).toHaveFocus()
    expect(row).toHaveAttribute('aria-current', 'true')
    expect(row.closest('li')).toHaveAttribute('data-reached', 'false')
    fireEvent.keyDown(row, { key: 'Escape' })
    expect(screen.getByRole('button', { name: /F-35B 02 attacking.*find in Map/ })).toHaveFocus()
  })

  it('keeps location and preview controls disabled during preparation and recovery', async () => {
    readinessStore.setState({ phase: 'preparing' })
    render(<App />)
    const panel = await openPanel()
    expect(within(panel.getByRole('group', { name: 'Map destinations' })).getByRole('button', { name: 'Inspection bay' })).toBeDisabled()
    fireEvent.click(panel.getByRole('button', { name: 'Events' }))
    const row = panel.getByRole('button', { name: /Preview Central fuel-storage cascade/ })
    expect(row).toBeDisabled()
    const before = clock()
    fireEvent.click(row)
    expect(clock()).toBe(before)
    act(() => readinessStore.setState({ phase: 'ready' }))
    expect(row).toBeEnabled()
    act(() => readinessStore.setState({ phase: 'cancelled' }))
    expect(row).toBeDisabled()
  })
})
