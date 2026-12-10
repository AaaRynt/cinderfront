/** Restore the older map bytes by removing only the two new footprint records. */
export function withoutFacilityEntryAdditions(path: string, source: string) {
  if (path === 'assets/map/map-spec.yaml') {
    return source.replace(/^    - id: harbor_service_entry_boundary\n[\s\S]*?(?=^    - id: harbor_maintenance_accommodation\n)/m, '').replace(/^    - id: radar_access_observation_cabin\n[\s\S]*?(?=^    - id: radar_search_site\n)/m, '')
  }
  if (path === 'assets/map/map-layout.svg') return source.replace(/^        <g id="(?:harbor_service_entry_boundary|radar_access_observation_cabin)">[^\n]+\n/gm, '')
  return source
}
