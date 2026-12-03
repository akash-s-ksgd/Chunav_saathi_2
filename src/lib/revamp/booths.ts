/* ──────────────────────────────────────────────────────────────
 * Booth utilities for the map explorer.
 *
 * Real booth metadata (from OCR'd ECI final rolls) lives in
 * /data/rolls.json. For districts without roll coverage we generate
 * deterministic DEMO booths around the district centroid so the
 * explorer is usable nationwide. Demo booths are always labelled.
 * ────────────────────────────────────────────────────────────── */

export interface Booth {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  source: 'roll' | 'demo';
  boothId?: string;
  totalVoters?: number;
}

export interface RollBooth {
  boothId: string;
  assemblyConstituency: string;
  acName: string;
  stateId: string;
  district: string;
  tehsil?: string;
  village?: string;
  year?: number;
  pollingStation: string;
  totalVoters: number;
  voters?: RollVoter[];
}

export interface RollVoter {
  serial: number;
  name: string;
  relativeName: string;
  relation: string;
  houseNumber: string;
  age: number;
  gender: string;
}

/* Deterministic PRNG so demo booths never jump between renders. */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const VENUES = [
  'Govt. Higher Primary School',
  'Govt. High School',
  'Zilla Parishad Hall',
  'Anganwadi Centre',
  'Community Hall',
  'Govt. Pre-University College',
  'Municipal Office Annexe',
  'Panchayat Bhavan',
];

const LOCALITIES = ['Central', 'North', 'South', 'East', 'West', 'Old Town'];

export function getDemoBooths(
  stateId: string,
  district: string,
  centroid: [number, number],
  bbox: [number, number, number, number]
): Booth[] {
  const rand = mulberry32(hashString(`${stateId}:${district}`));
  const count = 4 + Math.floor(rand() * 4); // 4–7 demo booths
  const booths: Booth[] = [];
  const [cx, cy] = centroid;
  const [minX, minY, maxX, maxY] = bbox;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.8;
    const radius = 0.05 + rand() * 0.12;
    const lat = Math.min(maxY - 0.02, Math.max(minY + 0.02, cy + Math.sin(angle) * radius));
    const lng = Math.min(maxX - 0.02, Math.max(minX + 0.02, cx + Math.cos(angle) * radius));
    const venue = VENUES[Math.floor(rand() * VENUES.length)];
    const locality = LOCALITIES[Math.floor(rand() * LOCALITIES.length)];
    booths.push({
      id: `demo-${stateId}-${hashString(district + i)}`,
      name: `${venue}, ${locality} ${district}`,
      address: `${venue}, ${locality} ${district}`,
      lat,
      lng,
      source: 'demo',
    });
  }
  return booths;
}

/* Real booths from the OCR'd rolls, placed at approximate positions
 * inside the district (the scanned rolls have no GPS data). */
export function getRollBooths(rolls: RollBooth[], district: string, bbox: [number, number, number, number]): Booth[] {
  const [minX, minY, maxX, maxY] = bbox;
  const w = maxX - minX;
  const h = maxY - minY;
  const rand = mulberry32(hashString(`roll:${district}`));
  /* The rolls say "Bangalore Urban", the map says "Bengaluru Urban" —
   * normalise known rename variants before comparing. */
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/bangalore/g, 'bengaluru')
      .replace(/bellary/g, 'ballari')
      .replace(/mysore/g, 'mysuru')
      .replace(/gurgaon/g, 'gurugram')
      .replace(/pondicherry/g, 'puducherry')
      .replace(/orissa/g, 'odisha')
      .replace(/[^a-z]/g, '');
  const target = norm(district);
  return rolls
    .filter((b) => norm(b.district) === target)
    .map((b, i) => {
      // spread booths in a loose ring inside the district
      const angle = (i / Math.max(1, rolls.length)) * Math.PI * 2 + rand() * 0.5;
      const lat = minY + h * (0.35 + 0.3 * rand() + 0.14 * Math.sin(angle));
      const lng = minX + w * (0.35 + 0.3 * rand() + 0.14 * Math.cos(angle));
      const station = b.pollingStation.replace(/\s+/g, ' ').trim();
      const name = station || `Polling Station ${b.boothId}`;
      return {
        id: b.boothId,
        boothId: b.boothId,
        name,
        address: `${name}, ${b.village ? b.village + ', ' : ''}${b.district}, Karnataka`,
        lat: Math.min(maxY - 0.01, Math.max(minY + 0.01, lat)),
        lng: Math.min(maxX - 0.01, Math.max(minX + 0.01, lng)),
        source: 'roll' as const,
        totalVoters: b.totalVoters,
      };
    });
}

/* ── Google Maps directions ─────────────────────────────────────
 * Opens Google Maps with a route from the user's current location
 * (via the browser Geolocation API) to the booth. If the user denies
 * location access we still open the destination — Maps will ask for
 * a starting point itself. */
export function openDirections(booth: Booth) {
  const destination = booth.source === 'roll' ? booth.address : `${booth.lat},${booth.lng}`;
  const build = (origin?: string) => {
    const url = new URL('https://www.google.com/maps/dir/?api=1');
    url.searchParams.set('destination', destination);
    if (origin) url.searchParams.set('origin', origin);
    url.searchParams.set('travelmode', 'driving');
    window.open(url.toString(), '_blank', 'noopener,noreferrer');
  };

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => build(`${pos.coords.latitude},${pos.coords.longitude}`),
      () => build(),
      { timeout: 6000, maximumAge: 60000 }
    );
  } else {
    build();
  }
}
