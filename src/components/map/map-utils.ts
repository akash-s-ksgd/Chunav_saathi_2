/* ──────────────────────────────────────────────────────────────
 * map-utils.ts — Helpers, display palettes, and styling for IndiaMap.
 * 
 * Party colours are strictly for visual identification.
 * ChunavSaathi is politically neutral and never ranks or recommends parties.
 * ────────────────────────────────────────────────────────────── */

import type { State, ElectionStatus } from '@/types';
import { getParty } from '@/lib/data';

export type MapViewMode = 'ruling-party' | 'alliance' | 'elections' | 'voter-segments';

/* ── Adjusted display colors for visual distinction (Item 3.8) ─ */
/* Checked for near-duplicates (e.g. DMK vs CPIM vs JKNC reds, JDU vs JMM greens) */
export const DISPLAY_PARTY_COLORS: Record<string, string> = {
  BJP: '#FF6B00', // Saffron
  INC: '#0284C7', // Sky blue (accessible contrast)
  AAP: '#0369A1', // Deep blue
  AITC: '#16A34A', // Vibrant green
  DMK: '#DC2626', // Bright red
  TDP: '#EAB308', // Amber yellow
  JDU: '#047857', // Forest green
  CPIM: '#991B1B', // Dark crimson / maroon (distinct from DMK red)
  JMM: '#0D9488', // Teal-emerald (distinct from JDU/AITC)
  JKNC: '#C2410C', // Rust / terracotta (distinct from DMK/CPIM)
  NPP: '#854D0E', // Bronze / dark golden
  NDPP: '#475569', // Slate steel blue
  ZPM: '#65A30D', // Lime / olive green
  SKM: '#D97706', // Warm amber / ochre
  AINRC: '#7C3AED', // Purple / violet
  DEFAULT: '#9CA3AF', // Neutral gray (President's rule / vacant)
};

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
    if (!state.rulingParty) {
      return isDark ? '#334155' : '#D1D5DB';
    }
    const party = getParty(state.rulingParty);
    return DISPLAY_PARTY_COLORS[state.rulingParty] || party?.color || DISPLAY_PARTY_COLORS.DEFAULT;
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
