import { withoutFacilityEntryAdditions } from './stage10dMapReview'

/** Project the two mapped maintenance-apron additions out of historical byte comparisons. */
export function withoutHarborServiceAdditions(path: string, source: string) {
  const text = withoutFacilityEntryAdditions(path, source)
  if (path === 'assets/map/map-spec.yaml') return text.replace(/^    - id: harbor_maintenance_accommodation\n[\s\S]*?(?=^    - id: harbor_south_service_apron\n)/m, '')
  if (path === 'assets/map/map-layout.svg') return text.replace(/^        <g id="harbor_maintenance_(accommodation|utilities)">[^\n]+\n/gm, '')
  return text
}
