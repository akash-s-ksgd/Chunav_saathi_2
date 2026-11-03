/* ──────────────────────────────────────────────────────────────
 * map-utils.ts — Helpers, display palettes, and styling for IndiaMap.
 * 
 * Party colours are strictly for visual identification.
 * ChunavSaathi is politically neutral and never ranks or recommends parties.
 * ────────────────────────────────────────────────────────────── */

import type { State, ElectionStatus } from '@/types';
import { getParty } from '@/lib/data';

export type MapViewMode = 'ruling-party' | 'alliance' | 'elections' | 'voter-segments';

export const DEFAULT_PARTY_COLOR = '#9CA3AF';

export function getPartyColor(partyId: string | null | undefined): string {
  return partyId ? getParty(partyId)?.color ?? DEFAULT_PARTY_COLOR : DEFAULT_PARTY_COLOR;
}

export const ALLIANCE_COLORS: Record<string, string> = {
  NDA: '#FF6B00',
  INDIA: '#0072B1',
  Other: '#6B7280',
  NONE: '#9CA3AF',
};

export const ELECTION_STATUS_COLORS: Record<ElectionStatus, {
  fill: string;
  stroke: string;
  label: string;
}> = {
  ongoing: {
    fill: 'rgba(234, 88, 12, 0.15)',
    stroke: '#EA580C',
    label: 'Voting Ongoing',
  },
  upcoming: {
    fill: 'rgba(37, 99, 235, 0.1)',
    stroke: '#2563EB',
    label: 'Upcoming Election',
  },
  completed: {
    fill: 'rgba(107, 114, 128, 0.08)',
    stroke: '#6B7280',
    label: 'Recently Completed',
  },
};

export const TINY_UT_IDS = ['DL', 'CH', 'DH', 'PY', 'LD', 'AN'];

/**
 * Returns fill color for a state based on the active view mode.
 */
export function getStateFill(
  state: State | undefined,
  view: MapViewMode,
  electionStatus?: ElectionStatus,
  isDark = false
): string {
  if (!state) {
    return isDark ? '#1E293B' : '#E5E7EB';
  }

  if (view === 'ruling-party') {
    return state.rulingParty
      ? getPartyColor(state.rulingParty)
      : isDark ? '#334155' : '#D1D5DB';
  }

  if (view === 'alliance') {
    if (!state.alliance) {
      return isDark ? '#334155' : '#D1D5DB';
    }
    return ALLIANCE_COLORS[state.alliance] || ALLIANCE_COLORS.Other;
  }

  if (view === 'elections') {
    if (!electionStatus) {
      return isDark ? '#1E293B' : '#F3F4F6';
    }
    return ELECTION_STATUS_COLORS[electionStatus].fill;
  }

  if (view === 'voter-segments') {
    return isDark ? '#334155' : '#E5E7EB';
  }

  return isDark ? '#1E293B' : '#E5E7EB';
}

/**
 * Returns stroke properties for election view mode.
 */
export function getElectionStrokeProps(status?: ElectionStatus) {
  if (!status) {
    return {
      stroke: 'var(--color-border)',
      strokeWidth: 1,
      strokeDasharray: 'none',
    };
  }

  switch (status) {
    case 'ongoing':
      return {
        stroke: '#EA580C',
        strokeWidth: 2.5,
        strokeDasharray: 'none',
      };
    case 'upcoming':
      return {
        stroke: '#2563EB',
        strokeWidth: 2,
        strokeDasharray: '5,4',
      };
    case 'completed':
      return {
        stroke: '#9CA3AF',
        strokeWidth: 1.2,
        strokeDasharray: 'none',
      };
  }
}
