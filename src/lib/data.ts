/* ──────────────────────────────────────────────────────────────
 * Typed loaders for read-only reference data.
 * Data is imported at build time — no runtime fetch for these.
 * ────────────────────────────────────────────────────────────── */

import type { State, Party, Election, ElectionStatus, ElectionWithStatus, ElectorData, BoothElectoralRoll } from '@/types';

import statesData from '../../demo-data/states.json';
import partiesData from '../../demo-data/parties.json';
import electionsData from '../../demo-data/elections.json';
import geoJsonData from '../../demo-data/india-states.json';
import electorsData from '../../demo-data/electors-2024.json' with { type: 'json' };
import boothElectoralRollsData from '../../demo-data/costituents/booth-electoral-rolls.json' with { type: 'json' };

/* ── Typed exports ──────────────────────────────────────────── */

export const states: State[] = statesData as State[];
export const parties: Party[] = partiesData as Party[];
export const elections: Election[] = electionsData as Election[];
export const indiaGeoJson = geoJsonData;
export const electors: Record<string, ElectorData> = electorsData as Record<string, ElectorData>;
export const boothElectoralRolls: Record<string, { assemblyConstituency: string; booths: BoothElectoralRoll[] }> = boothElectoralRollsData as Record<string, { assemblyConstituency: string; booths: BoothElectoralRoll[] }>;

/* ── Lookup maps ────────────────────────────────────────────── */

const stateMap = new Map<string, State>(states.map((s) => [s.id, s]));
const partyMap = new Map<string, Party>(parties.map((p) => [p.id, p]));
const electorMap = new Map<string, ElectorData>(Object.entries(electors));
const boothRollsMap = new Map<string, { assemblyConstituency: string; booths: BoothElectoralRoll[] }>(Object.entries(boothElectoralRolls));

export function getState(id: string): State | undefined {
  return stateMap.get(id);
}

export function getParty(id: string): Party | undefined {
  return partyMap.get(id);
}

export function getElectors(stateId: string): ElectorData | undefined {
  return electorMap.get(stateId);
}

export function getAllElectors(): ElectorData[] {
  return Array.from(electorMap.values());
}

/* ── Booth Electoral Roll helpers ────────────────────────────── */

export function getBoothElectoralRolls(constituencyId: string): { assemblyConstituency: string; booths: BoothElectoralRoll[] } | undefined {
  return boothRollsMap.get(constituencyId);
}

export function getAllBoothElectoralRolls(): Array<{ assemblyConstituency: string; booths: BoothElectoralRoll[] }> {
  return Array.from(boothRollsMap.values());
}

export function getBoothsForConstituency(constituencyId: string): BoothElectoralRoll[] {
  const data = boothRollsMap.get(constituencyId);
  return data?.booths ?? [];
}

/* ── Election status logic ──────────────────────────────────── */

/**
 * Determine election status based on window dates.
 * - Before windowStart → upcoming
 * - Between windowStart and windowEnd (inclusive) → ongoing
 * - After windowEnd → completed
 *
 * Accepts an optional `now` parameter for demo-clock support.
 */
export function getElectionStatus(
  election: Election,
  now: Date = new Date()
): ElectionStatus {
  const start = new Date(election.windowStart + 'T00:00:00');
  const end = new Date(election.windowEnd + 'T23:59:59');
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (today < start) return 'upcoming';
  if (today > end) return 'completed';
  return 'ongoing';
}

/**
 * Returns all elections with their computed status.
 * The DEMO-ONGOING entry is always labelled "Demo" via its isDemo flag.
 */
export function getElectionsWithStatus(now?: Date): ElectionWithStatus[] {
  return elections.map((e) => ({
    ...e,
    status: getElectionStatus(e, now),
  }));
}

/**
 * Get elections for a specific state, sorted by year.
 */
export function getElectionsForState(
  stateId: string,
  now?: Date
): ElectionWithStatus[] {
  return getElectionsWithStatus(now)
    .filter((e) => e.stateId === stateId)
    .sort((a, b) => a.year - b.year);
}

/**
 * Get elections grouped by status.
 */
export function getElectionsByStatus(now?: Date): {
  ongoing: ElectionWithStatus[];
  upcoming: ElectionWithStatus[];
  completed: ElectionWithStatus[];
} {
  const all = getElectionsWithStatus(now);
  return {
    ongoing: all.filter((e) => e.status === 'ongoing'),
    upcoming: all
      .filter((e) => e.status === 'upcoming')
      .sort(
        (a, b) =>
          new Date(a.windowStart).getTime() - new Date(b.windowStart).getTime()
      ),
    completed: all
      .filter((e) => e.status === 'completed')
      .sort(
        (a, b) =>
          new Date(b.windowEnd).getTime() - new Date(a.windowEnd).getTime()
      ),
  };
}

/**
 * Days until an election starts.
 */
export function daysUntil(dateStr: string, now: Date = new Date()): number {
  const target = new Date(dateStr + 'T00:00:00');
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = target.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function hasValidElectionWindow(election: Election): boolean {
  const start = new Date(`${election.windowStart}T00:00:00`);
  const end = new Date(`${election.windowEnd}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return false;
  const latestEnd = new Date(start);
  latestEnd.setFullYear(latestEnd.getFullYear() + 1);
  return end <= latestEnd;
}

/* ── Data integrity check (used at build time) ──────────────── */

/**
 * Validates GeoJSON features match reference state IDs 1:1.
 * Fails if any feature is unmatched or missing.
 */
export function validateGeoJsonIntegrity(): void {
  interface GeoFeature {
    id?: string;
    properties?: { id?: string; name?: string; st_nm?: string };
  }
  const features: GeoFeature[] = (geoJsonData as { features?: GeoFeature[] }).features || [];
  const featureIds = new Set<string>();
  const errors: string[] = [];

  for (const f of features) {
    const id = f.id || f.properties?.id;
    if (!id) {
      errors.push(`Feature missing ID: ${JSON.stringify(f.properties)}`);
      continue;
    }
    if (!stateMap.has(id)) {
      errors.push(`GeoJSON feature "${id}" (${f.properties?.name || f.properties?.st_nm}) is not in states reference data`);
    }
    if (featureIds.has(id)) {
      errors.push(`Duplicate GeoJSON feature ID: "${id}"`);
    }
    featureIds.add(id);
  }

  for (const s of states) {
    if (!featureIds.has(s.id)) {
      errors.push(`State "${s.id}" (${s.name}) is missing from GeoJSON`);
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `GeoJSON integrity check failed:\n${errors.map((e) => `  - ${e}`).join('\n')}`
    );
  }
}

/**
 * Validates all election stateIds reference valid states.
 * Throws if any are unmatched.
 */
export function validateDataIntegrity(): void {
  const errors: string[] = [];

  for (const election of elections) {
    if (!stateMap.has(election.stateId)) {
      errors.push(
        `Election "${election.id}" references unknown stateId "${election.stateId}"`
      );
    }
    if (!hasValidElectionWindow(election)) {
      errors.push(`Election "${election.id}" has an invalid or longer-than-one-year date window`);
    }
  }

  for (const state of states) {
    if (state.rulingParty && !partyMap.has(state.rulingParty)) {
      errors.push(
        `State "${state.id}" references unknown party "${state.rulingParty}"`
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Data integrity check failed:\n${errors.map((e) => `  - ${e}`).join('\n')}`
    );
  }

  validateGeoJsonIntegrity();
}
