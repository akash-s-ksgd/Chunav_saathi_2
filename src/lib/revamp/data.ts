/* ──────────────────────────────────────────────────────────────
 * ChunavSaathi revamp preview — typed reference data.
 * Mirrors the shape of demo-data/ in the Chunav_saathi_2 repo.
 * ────────────────────────────────────────────────────────────── */

import statesJson from '@/data/revamp/states.json';
import partiesJson from '@/data/revamp/parties.json';
import electionsJson from '@/data/revamp/elections.json';
import electorsJson from '@/data/revamp/electors.json';

export interface StateInfo {
  id: string;
  name: string;
  nameHi: string;
  type: 'state' | 'ut';
  capital: string;
  rulingParty: string;
  alliance: string;
  chiefMinister: string;
  assemblySeats: number;
  lastElectionYear: number;
  nextDueYear: number;
  eciUrl: string;
}

export interface PartyInfo {
  id: string;
  name: string;
  abbreviation: string;
  color: string;
  alliance: string;
  symbol: string;
}

export interface ElectionInfo {
  id: string;
  stateId: string;
  type: string;
  year: number;
  windowStart: string;
  windowEnd: string;
  officialScheduleAnnounced: boolean;
}

export interface ElectorInfo {
  stateId: string;
  stateName: string;
  pollingStations: number;
  totalElectors: number;
  dataYear: number;
}

export const states = statesJson as StateInfo[];
export const parties = partiesJson as PartyInfo[];
export const elections = electionsJson as ElectionInfo[];
export const electors = electorsJson as Record<string, ElectorInfo>;

const stateMap = new Map(states.map((s) => [s.id, s]));
const partyMap = new Map(parties.map((p) => [p.id, p]));

export function getState(id: string) {
  return stateMap.get(id);
}

export function getParty(id: string) {
  return partyMap.get(id);
}

export type ElectionStatus = 'upcoming' | 'ongoing' | 'completed';

export interface ElectionWithStatus extends ElectionInfo {
  status: ElectionStatus;
  stateName: string;
  stateNameHi: string;
  daysUntilStart: number;
}

export function getElectionsWithStatus(now: Date = new Date()): ElectionWithStatus[] {
  return elections
    .map((e) => {
      const start = new Date(e.windowStart + 'T00:00:00');
      const end = new Date(e.windowEnd + 'T23:59:59');
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let status: ElectionStatus = 'completed';
      if (today < start) status = 'upcoming';
      else if (today <= end) status = 'ongoing';
      const daysUntilStart = Math.ceil((start.getTime() - today.getTime()) / 86400000);
      const state = stateMap.get(e.stateId);
      return {
        ...e,
        status,
        stateName: state?.name ?? e.stateId,
        stateNameHi: state?.nameHi ?? '',
        daysUntilStart,
      };
    })
    .sort((a, b) => a.windowStart.localeCompare(b.windowStart));
}

export const totalElectors = Object.values(electors).reduce((sum, s) => sum + s.totalElectors, 0);

export const totalPollingStations = Object.values(electors).reduce(
  (sum, s) => sum + (s.pollingStations || 0),
  0
);

export const FALLBACK_HEADLINES = [
  {
    title: 'ECI announces schedule for 2026 assembly elections in four states and one UT',
    sourceName: 'The Hindu',
    publishedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    link: 'https://eci.gov.in',
  },
  {
    title: 'Kerala, Tamil Nadu, West Bengal and Assam head to polls in 2026 assembly contests',
    sourceName: 'Indian Express',
    publishedAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
    link: 'https://indianexpress.com',
  },
  {
    title: 'Special summary revision of electoral rolls begins across states',
    sourceName: 'Deccan Herald',
    publishedAt: new Date(Date.now() - 9 * 3600_000).toISOString(),
    link: 'https://www.deccanherald.com',
  },
  {
    title: 'Young voters: campus voter registration drives see record enrolment this year',
    sourceName: 'The Times of India',
    publishedAt: new Date(Date.now() - 14 * 3600_000).toISOString(),
    link: 'https://timesofindia.indiatimes.com',
  },
  {
    title: 'Voter Helpline app crosses major milestone in citizen grievance redressal',
    sourceName: 'Business Standard',
    publishedAt: new Date(Date.now() - 20 * 3600_000).toISOString(),
    link: 'https://www.business-standard.com',
  },
  {
    title: 'Candidate affidavits go digital: how to check criminal, financial disclosures online',
    sourceName: 'Scroll.in',
    publishedAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
    link: 'https://scroll.in',
  },
];
