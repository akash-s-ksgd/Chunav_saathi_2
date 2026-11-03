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

/* ── Alliance colours ───────────────────────────────────────── */

export const ALLIANCE_COLORS: Record<string, string> = {
  NDA: '#FF6B00',
  INDIA: '#0072B1',
  Other: '#6B7280',
};
