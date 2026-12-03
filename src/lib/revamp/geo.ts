/* ──────────────────────────────────────────────────────────────
 * Shared helpers for the interactive India map.
 * ────────────────────────────────────────────────────────────── */

export interface DistrictSummary {
  district: string;
  st_nm: string;
  stateId: string;
  bbox: [number, number, number, number];
  centroid: [number, number];
}

export interface GeoSummary {
  states: Record<
    string,
    { name: string; file: string; bbox: [number, number, number, number]; districtCount: number }
  >;
  districts: Record<string, DistrictSummary[]>;
}

export interface GeoFeature {
  type: 'Feature';
  properties: Record<string, string>;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    /** Polygon: array of rings; MultiPolygon: array of polygons (each of rings). */
    coordinates: unknown;
  };
}

let summaryCache: GeoSummary | null = null;

export async function loadSummary(): Promise<GeoSummary> {
  if (summaryCache) return summaryCache;
  const res = await fetch('/geo/summary.json');
  if (!res.ok) throw new Error('summary fetch failed');
  summaryCache = (await res.json()) as GeoSummary;
  return summaryCache;
}

let statesCache: GeoFeature[] | null = null;

export async function loadIndiaStates(): Promise<GeoFeature[]> {
  if (statesCache) return statesCache;
  const res = await fetch('/geo/india-states.geojson');
  if (!res.ok) throw new Error('india-states fetch failed');
  const data = (await res.json()) as { features: GeoFeature[] };
  statesCache = data.features;
  return statesCache;
}

const districtsCache = new Map<string, GeoFeature[]>();

export async function loadDistricts(file: string): Promise<GeoFeature[]> {
  if (districtsCache.has(file)) return districtsCache.get(file)!;
  const res = await fetch(`/geo/districts/${file}`);
  if (!res.ok) throw new Error('districts fetch failed');
  const data = (await res.json()) as { features: GeoFeature[] };
  districtsCache.set(file, data.features);
  return data.features;
}

let rollsCache: import('./booths').RollBooth[] | null = null;

export async function loadRolls(): Promise<import('./booths').RollBooth[]> {
  if (rollsCache) return rollsCache;
  let rolls: import('./booths').RollBooth[] = [];
  try {
    const res = await fetch('/data/rolls.json');
    if (res.ok) {
      const data: { booths?: import('./booths').RollBooth[] } = await res.json();
      rolls = data.booths ?? [];
    }
  } catch {
    rolls = [];
  }
  rollsCache = rolls;
  return rolls;
}

/* Normalise a state name so geojson st_nm matches states.json names. */
export function normalizeStateName(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim();
}

/* Build a st_nm -> stateId map from the summary (uses its districts' st_nm). */
export function buildStateNameMap(summary: GeoSummary): Map<string, string> {
  const map = new Map<string, string>();
  for (const [sid, districts] of Object.entries(summary.districts)) {
    for (const d of districts) {
      map.set(normalizeStateName(d.st_nm), sid);
    }
  }
  // Delhi geojson uses "Delhi"; districts summary uses "NCT of Delhi"
  map.set('delhi', 'DL');
  return map;
}

/* Geometry → SVG path data (equirectangular lng/lat, y flipped). */
export function geometryToPath(geom: GeoFeature['geometry']): string {
  const rings: number[][][] =
    geom.type === 'Polygon'
      ? [(geom.coordinates as number[][][])[0]]
      : (geom.coordinates as number[][][][]).map((p) => p[0]);
  return rings
    .map(
      (ring) =>
        ring
          .map(([lng, lat], i) => `${i === 0 ? 'M' : 'L'}${lng.toFixed(3)},${(-lat).toFixed(3)}`)
          .join('') + 'Z'
    )
    .join(' ');
}

/* Compute a bbox over a list of features. */
export function featuresBbox(features: GeoFeature[]): [number, number, number, number] | null {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const visit = (coords: number[][]) => {
    for (const [x, y] of coords) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  };
  for (const f of features) {
    const g = f.geometry;
    if (g.type === 'Polygon') visit((g.coordinates as number[][][])[0]);
    else for (const poly of g.coordinates as number[][][][]) visit(poly[0]);
  }
  if (minX === Infinity) return null;
  return [minX, minY, maxX, maxY];
}
