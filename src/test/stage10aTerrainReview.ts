import review from './stage10aReviewedTerrain.json'
import { withoutHarborServiceAdditions } from './stage10bMapReview'

export { review as reviewedTerrain }

// Apply only individually recorded leaves to a copy of the fixed reference.
// Every unlisted field, including road meshes and the landing-grade indexes,
// continues to be compared directly with its historical bytes.
export function withTerrainChanges<T>(reference: T, changes: Record<string, string | number>): T {
  const result = structuredClone(reference)
  for (const [path, value] of Object.entries(changes)) {
    const fields = path.split('/')
    let owner = result as Record<string, unknown>
    for (const key of fields.slice(0, -1)) owner = owner[key] as Record<string, unknown>
    const last = fields.at(-1)!
    if (!Object.hasOwn(owner, last)) throw new Error('Missing reviewed terrain field ' + path)
    owner[last] = value
  }
  return result
}

export function beforeTerrainAndServiceAdditions(path: string, source: string) {
  const text = withoutHarborServiceAdditions(path, source)
  if (path === 'assets/map/map-spec.yaml') return text.replace(/    - id: drainage_west_bluff_creek\n[\s\S]*?(?=    - id: drainage_industrial_south_channel\n)/, '')
  if (path === 'assets/map/map-layout.svg') return text.replace(/      <g id="drainage_west_bluff_creek">[\s\S]*?<\/g>\n/, '').replace(/      <text [^\n>]*>West Bluff Creek<\/text>\n/, '')
  return text
}
