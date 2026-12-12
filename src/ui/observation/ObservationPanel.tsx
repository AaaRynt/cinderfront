import { List, Map, Search, X } from 'lucide-react'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { RuntimeWorldState } from '@/simulation/runtime'

import { useCameraStore } from '@/scene/camera/cameraStore'
import { formatRuntimeTime } from '@/simulation/runtimeTime'

import type { ObservationEvent, ObservationEventId } from './eventLocations'

import { findObservationEvents, OBSERVATION_EVENTS, observationEventsById } from './eventLocations'
import { previewObservation } from './navigation'
import { ObservationMap } from './ObservationMap'
import './observationPanel.css'

function revealRow(list: HTMLOListElement, id: ObservationEventId, focus = false) {
  const row = list.querySelector<HTMLLIElement>(`[data-event-id="${id}"]`)
  if (!row) return
  const bounds = list.getBoundingClientRect()
  const item = row.getBoundingClientRect()
  if (item.top < bounds.top) list.scrollTop += item.top - bounds.top
  else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom
  if (focus) (row.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? row).focus({ preventScroll: true })
}

const EventList = memo(function EventList({ query, reachedCount, ready, selected, onPreview }: { query: string; reachedCount: number; ready: boolean; selected?: ObservationEventId; onPreview: (entry: ObservationEvent) => void }) {
  const list = useRef<HTMLOListElement>(null)
  const entries = useMemo(() => findObservationEvents(query), [query])

  useLayoutEffect(() => {
    if (selected && list.current) revealRow(list.current, selected)
  }, [selected])

  return (
    <>
      <p className="observation-result-count" role="status">
        {query.trim() ? `${entries.length} of ${OBSERVATION_EVENTS.length} events` : `${OBSERVATION_EVENTS.length} events`}
      </p>
      <ol ref={list} className="observation-event-list" aria-label="Authored events" id="observation-event-list" data-hud-scroll>
        {entries.map((entry) => {
          const { id, atSeconds } = entry.event
          const reached = entry.index < reachedCount
          return (
            <li key={id} tabIndex={-1} data-event-id={id} data-reached={reached}>
              <button type="button" disabled={!ready} aria-current={id === selected ? 'true' : undefined} aria-label={`Preview ${entry.label} at ${entry.timeLabel}`} onClick={() => onPreview(entry)}>
                <time dateTime={`PT${atSeconds}S`}>{entry.timeLabel}</time>
                <strong>{entry.label}</strong>
                <span className="observation-event-place">{entry.place?.name ?? 'Across the scene'}</span>
                <span className="observation-event-reached">{reached ? 'Reached' : 'Upcoming'}</span>
              </button>
            </li>
          )
        })}
        {entries.length === 0 && <li className="observation-no-events">No events match this search.</li>}
      </ol>
    </>
  )
})

export default function ObservationPanel({ initialEvent, onClose, playing, ready, world }: { initialEvent?: ObservationEventId; onClose: () => void; playing: boolean; ready: boolean; world: RuntimeWorldState }) {
  const [section, setSection] = useState<'map' | 'events'>(initialEvent ? 'events' : 'map')
  const [selection, setSelection] = useState<{ id: ObservationEventId; previewed: boolean } | undefined>(initialEvent ? { id: initialEvent, previewed: false } : undefined)
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const panel = useRef<HTMLElement>(null)
  const activePreset = useCameraStore((state) => state.preset)
  const entry = selection && observationEventsById.get(selection.id)
  const anchor = useMemo(() => entry?.place?.anchor?.(entry.event.atSeconds), [entry])
  const previewPaused = selection?.previewed && !playing && entry?.event.atSeconds === world.timeSeconds
  const { aftermathSeconds, phase } = world.runtime

  useLayoutEffect(() => {
    const list = panel.current?.querySelector<HTMLOListElement>('#observation-event-list')
    if (initialEvent && list) revealRow(list, initialEvent, true)
    else heading.current?.focus({ preventScroll: true })
  }, [initialEvent])

  const onPreview = useCallback((next: ObservationEvent) => {
    if (previewObservation(next.event.atSeconds, next.place?.preset)) setSelection({ id: next.event.id, previewed: true })
  }, [])

  return (
    <aside
      aria-labelledby="observation-panel-title"
      className="observation-panel hud-panel"
      data-hud-scroll
      id="observation-panel"
      ref={panel}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="observation-panel-head">
        <div>
          <h2 id="observation-panel-title" tabIndex={-1} ref={heading}>
            Map &amp; events
          </h2>
          <p>{phase === 'aftermath' ? `${formatRuntimeTime(Math.floor(world.timeSeconds))} · Aftermath +${formatRuntimeTime(Math.floor(aftermathSeconds)).slice(2)}` : `${formatRuntimeTime(Math.floor(world.timeSeconds))} · Scripted operation`}</p>
        </div>
        <button type="button" className="observation-icon-button" aria-label="Close map and events" title="Close map and events" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="observation-sections" role="group" aria-label="Observation panel view">
        <button type="button" aria-pressed={section === 'map'} onClick={() => setSection('map')}>
          <Map size={14} aria-hidden="true" /> Map
        </button>
        <button type="button" aria-pressed={section === 'events'} onClick={() => setSection('events')}>
          <List size={15} aria-hidden="true" /> Events
        </button>
      </div>
      {!ready && (
        <p className="observation-wait" role="status">
          Camera moves and previews are available when the scene is ready.
        </p>
      )}
      {section === 'map' ? (
        <ObservationMap activePreset={activePreset} anchor={anchor} entry={entry} ready={ready} world={world} />
      ) : (
        <div className="observation-events">
          <div className="observation-search">
            <Search aria-hidden="true" size={15} />
            <input ref={search} type="search" aria-label="Find an event" aria-controls="observation-event-list" placeholder="Find an event, place or time" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
            {query && (
              <button
                type="button"
                className="observation-icon-button"
                aria-label="Clear event search"
                title="Clear event search"
                onClick={() => {
                  setQuery('')
                  search.current?.focus()
                }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="observation-event-note">
            <p role="status">{previewPaused ? `Preview paused at ${entry.timeLabel}. Press Play to continue.` : 'Select an event to pause and preview.'}</p>
            {entry && (
              <button type="button" onClick={() => setSection('map')}>
                Show on map
              </button>
            )}
          </div>
          <EventList query={query} reachedCount={world.reachedEvents.length} ready={ready} selected={selection?.id} onPreview={onPreview} />
        </div>
      )}
    </aside>
  )
}
