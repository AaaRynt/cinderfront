import { List, Map, Search, X } from 'lucide-react'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { formatRuntimeTime, runtimeProgress } from '@/simulation/runtimeTime'
import { useSimulationStore } from '@/simulation/store'

import type { ObservationEvent, ObservationEventId } from './eventLocations'

import { findObservationEvents, OBSERVATION_EVENTS, observationEventsById, reachedObservationEventCount } from './eventLocations'
import { frameMapEvent, MAP_OVERVIEW } from './mapViewport'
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

const EventRow = memo(function EventRow({ entry, reached, ready, selected, onPreview }: { entry: ObservationEvent; reached: boolean; ready: boolean; selected: boolean; onPreview: (entry: ObservationEvent) => void }) {
  const { id, atSeconds } = entry.event
  const statusId = `event-status-${id}`
  return (
    <li tabIndex={-1} data-event-id={id} data-reached={reached}>
      <button type="button" disabled={!ready} aria-current={selected ? 'true' : undefined} aria-describedby={statusId} aria-label={`Preview ${entry.label} at ${entry.timeLabel}`} onClick={() => onPreview(entry)}>
        <time dateTime={`PT${atSeconds}S`}>{entry.timeLabel}</time>
        <strong>{entry.label}</strong>
        <span className="observation-event-place">{entry.place?.name ?? 'Across the scene'}</span>
        <span className="observation-event-reached" id={statusId}>
          {reached ? 'Reached' : 'Upcoming'}
        </span>
      </button>
    </li>
  )
})

const EventList = memo(function EventList({ query, ready, selected, onPreview }: { query: string; ready: boolean; selected?: ObservationEventId; onPreview: (entry: ObservationEvent) => void }) {
  const reachedCount = useSimulationStore((state) => reachedObservationEventCount(state.timeSeconds))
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
        {entries.map((entry) => (
          <EventRow key={entry.event.id} entry={entry} reached={entry.index < reachedCount} ready={ready} selected={entry.event.id === selected} onPreview={onPreview} />
        ))}
        {entries.length === 0 && <li className="observation-no-events">No events match this search.</li>}
      </ol>
    </>
  )
})

function PanelClock() {
  const seconds = useSimulationStore((state) => Math.floor(state.timeSeconds))
  const { phase, aftermathSeconds } = runtimeProgress(seconds)
  return <p>{phase === 'aftermath' ? `${formatRuntimeTime(seconds)} · Aftermath +${formatRuntimeTime(aftermathSeconds).slice(2)}` : `${formatRuntimeTime(seconds)} · Scripted operation`}</p>
}

function PreviewStatus({ entry }: { entry: ObservationEvent }) {
  const paused = useSimulationStore((state) => !state.isPlaying && state.timeSeconds === entry.event.atSeconds)
  return <p role="status">{paused ? `Preview paused at ${entry.timeLabel}. Press Play to continue.` : 'Select an event to pause and preview.'}</p>
}

export default memo(function ObservationPanel({ initialEvent, onClose, ready }: { initialEvent?: ObservationEventId; onClose: () => void; ready: boolean }) {
  const [section, setSection] = useState<'map' | 'events'>(initialEvent ? 'events' : 'map')
  const [selection, setSelection] = useState<{ id: ObservationEventId; previewed: boolean } | undefined>(initialEvent ? { id: initialEvent, previewed: false } : undefined)
  const [query, setQuery] = useState('')
  const [view, setView] = useState(MAP_OVERVIEW)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const panel = useRef<HTMLElement>(null)
  const mapTab = useRef<HTMLButtonElement>(null)
  const entry = selection && observationEventsById.get(selection.id)
  const anchor = useMemo(() => entry?.place?.anchor?.(entry.event.atSeconds), [entry])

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
          <PanelClock />
        </div>
        <button type="button" className="observation-icon-button" aria-label="Close map and events" title="Close map and events" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="observation-sections" role="group" aria-label="Observation panel view">
        <button type="button" ref={mapTab} aria-pressed={section === 'map'} onClick={() => setSection('map')}>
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
        <ObservationMap anchor={anchor} entry={entry} ready={ready} view={view} setView={setView} />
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
            {selection?.previewed && entry ? <PreviewStatus entry={entry} /> : <p role="status">Select an event to pause and preview.</p>}
            {entry && (
              <button
                type="button"
                onClick={() => {
                  setView(frameMapEvent(anchor))
                  setSection('map')
                  mapTab.current?.focus({ preventScroll: true })
                }}
              >
                Show on map
              </button>
            )}
          </div>
          <EventList query={query} ready={ready} selected={selection?.id} onPreview={onPreview} />
        </div>
      )}
    </aside>
  )
})
