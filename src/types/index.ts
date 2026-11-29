/* ──────────────────────────────────────────────────────────────
 * State / Party / Election types — mirrors demo-data JSON.
 * Read-only reference data; do NOT mutate.
 * ────────────────────────────────────────────────────────────── */

export interface State {
  id: string; // ISO 3166-2:IN code (e.g. "KA", "TS", "UK")
  name: string;
  nameHi: string;
  nameKn: string;
  type: 'state' | 'ut';
  capital: string;
  rulingParty: string | null;
  alliance: 'NDA' | 'INDIA' | 'Other' | null;
  chiefMinister: string | null;
  assemblySeats: number;
  lastElectionYear: number | null;
  nextDueYear: number | null;
  eciUrl: string;
  note?: string;
}

export interface Party {
  id: string;
  name: string;
  nameHi: string;
  nameKn: string;
  abbreviation: string;
  color: string; // hex, for map identification only
  alliance: 'NDA' | 'INDIA' | 'Other';
  founded: number;
  symbol: string;
}

export type ElectionStatus = 'upcoming' | 'ongoing' | 'completed';

export interface Election {
  id: string;
  stateId: string;
  type: 'assembly' | 'general';
  year: number;
  windowStart: string; // ISO date
  windowEnd: string; // ISO date
  officialScheduleAnnounced: boolean;
  verifyNote: string | null;
  isDemo?: boolean;
}

export interface ElectionWithStatus extends Election {
  status: ElectionStatus;
}

/* ── Firestore models ───────────────────────────────────────── */

export type ComplaintStatus = 'pending' | 'in-review' | 'resolved' | 'rejected';

export type ComplaintCategory =
  | 'booth-issue'
  | 'voter-id'
  | 'intimidation'
  | 'misinformation'
  | 'accessibility'
  | 'other';

export interface Complaint {
  id: string;
  userId: string;
  category: ComplaintCategory;
  stateId: string;
  district: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  isSample: boolean;
  idempotencyKey: string;
}

export interface Booth {
  id: string;
  name: string;
  stateId: string;
  district: string;
  address: string;
  isAccessible: boolean;
  latitude: number | null;
  longitude: number | null;
  isSample: boolean;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  stateId: string | null;
  constituency: string | null;
  language: 'en' | 'hi' | 'kn';
  epicNumber: string | null;
  role: 'citizen' | 'admin';
  createdAt: string;
  updatedAt: string;
  onboardingComplete: boolean;
  onboardingChecklist: {
    emailVerified: boolean;
    stateSet: boolean;
    mapExplored: boolean;
    assistantUsed: boolean;
  };
}

/* ── Elector data (ECI 2024) ─────────────────────────────────── */

export interface ElectorBreakdown {
  male: number;
  female: number;
  thirdGender: number;
  total: number;
}

export interface ElectorData {
  stateId: string;
  stateName: string;
  pollingStations: number;
  generalElectors: ElectorBreakdown;
  overseasElectors: ElectorBreakdown;
  serviceElectors: ElectorBreakdown;
  totalElectors: number;
  dataYear: number;
  source: string;
}

/* ── Alliance colours ───────────────────────────────────────── */

export const ALLIANCE_COLORS: Record<string, string> = {
  NDA: '#FF6B00',
  INDIA: '#0072B1',
  Other: '#6B7280',
};

/* ── Booth / Electoral Roll data (ECI PDF) ───────────────────── */

export interface VoterRecord {
  epicNumber: string;          // EPIC / Voter ID number
  name: string;                // Voter name
  relativeName?: string;       // Father's/Husband's name
  relativeType?: 'father' | 'husband' | 'mother' | 'wife' | 'other';
  houseNumber?: string;        // House/door number
  age?: number;                // Age
  gender?: 'male' | 'female' | 'third';
  photoAvailable?: boolean;    // Whether photo is in roll
  partNumber?: string;         // Part/Section number
  serialNumber?: string;       // Serial number in part
}

export interface BoothElectoralRoll {
  boothId: string;             // Polling booth ID
  boothName?: string;          // Polling booth name
  stateId: string;             // State code
  district?: string;           // District
  assemblyConstituency?: string; // Assembly constituency number/name (e.g. "S10-152")
  parliamentaryConstituency?: string; // Parliamentary constituency
  year: number;                // Roll year (2025, 2026)
  revision?: string;           // Revision identifier
  language?: string;           // Language of roll (ENG, etc.)
  voters: VoterRecord[];       // List of voters
  totalVoters: number;         // Total count
  maleVoters: number;          // Male count
  femaleVoters: number;        // Female count
  thirdGenderVoters: number;   // Third gender count
  sourcePdf?: string;          // Source PDF filename
  extractedAt?: string;        // ISO timestamp of extraction
}

export interface BoothData {
  boothId: string;
  name: string;
  stateId: string;
  district: string;
  address: string;
  isAccessible: boolean;
  latitude: number | null;
  longitude: number | null;
  isSample: boolean;
  // New electoral roll data
  electoralRolls?: BoothElectoralRoll[];
}
