/** Project the two mapped maintenance-apron additions out of historical byte comparisons. */
export function withoutHarborServiceAdditions(path: string, source: string) {
  if (path === 'assets/map/map-spec.yaml') return source.replace(/^    - id: harbor_maintenance_accommodation\n[\s\S]*?(?=^    - id: harbor_south_service_apron\n)/m, '')
  if (path === 'assets/map/map-layout.svg') return source.replace(/^        <g id="harbor_maintenance_(accommodation|utilities)">[^\n]+\n/gm, '')
  return source
}
