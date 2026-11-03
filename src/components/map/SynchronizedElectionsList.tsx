'use client';

/* ──────────────────────────────────────────────────────────────
 * SynchronizedElectionsList.tsx — Synchronized list beside India map.
 * Shows Ongoing, Upcoming (with countdown), and Recently Completed
 * elections. Clicking any entry highlights the state on the map.
 * ────────────────────────────────────────────────────────────── */

import React, { useState, useMemo } from 'react';
import {
  getElectionsWithStatus,
  getState,
  getParty,
  daysUntil,
} from '@/lib/data';
import type { ElectionWithStatus } from '@/types';
import { ELECTION_STATUS_COLORS, DISPLAY_PARTY_COLORS } from './map-utils';
import { Badge } from '@/components/ui/Badge';
import { Search, Calendar, Clock, Vote, CheckCircle2 } from 'lucide-react';
import styles from './SynchronizedElectionsList.module.css';

interface SynchronizedElectionsListProps {
  selectedStateId: string | null;
  onSelectState: (stateId: string) => void;
  currentDate?: Date;
}

type TabType = 'ongoing' | 'upcoming' | 'completed' | 'all';

export default function SynchronizedElectionsList({
  selectedStateId,
  onSelectState,
  currentDate = new Date(),
}: SynchronizedElectionsListProps) {
  const [activeTab, setActiveTab] = useState<TabType>('ongoing');
  const [searchQuery, setSearchQuery] = useState('');

  // Get all elections with computed status
  const allElections = useMemo(() => {
    return getElectionsWithStatus(currentDate);
  }, [currentDate]);

  // Group elections
  const grouped = useMemo(() => {
    const ongoing = allElections.filter((e) => e.status === 'ongoing');
    const upcoming = allElections
      .filter((e) => e.status === 'upcoming')
      .sort((a, b) => new Date(a.windowStart).getTime() - new Date(b.windowStart).getTime());
    const completed = allElections
      .filter((e) => e.status === 'completed')
      .sort((a, b) => new Date(b.windowEnd).getTime() - new Date(a.windowEnd).getTime());

    return { ongoing, upcoming, completed };
  }, [allElections]);

  // Filter based on active tab and search query
  const filteredList = useMemo(() => {
    let baseList: ElectionWithStatus[] = [];
    if (activeTab === 'ongoing') baseList = grouped.ongoing;
    else if (activeTab === 'upcoming') baseList = grouped.upcoming;
    else if (activeTab === 'completed') baseList = grouped.completed;
    else baseList = allElections;

    if (!searchQuery.trim()) return baseList;

    const q = searchQuery.toLowerCase().trim();
    return baseList.filter((e) => {
      const state = getState(e.stateId);
      return (
        e.stateId.toLowerCase().includes(q) ||
        (state && state.name.toLowerCase().includes(q)) ||
        (state && state.rulingParty && state.rulingParty.toLowerCase().includes(q))
      );
    });
  }, [activeTab, grouped, allElections, searchQuery]);

  return (
    <aside className={styles.container} aria-label="Elections schedule and list">
      {/* ── Header & Search ───────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h3 className={styles.title}>
            <Vote size={18} aria-hidden="true" />
            Elections Timeline
          </h3>
        </div>

        {/* Search Input */}
        <div className={styles.searchBox}>
          <Search size={15} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Filter state or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Filter elections by state name or code"
          />
        </div>

        {/* Tab Filters */}
        <div className={styles.tabs} role="tablist" aria-label="Election status tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ongoing'}
            className={`${styles.tabBtn} ${activeTab === 'ongoing' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('ongoing')}
          >
            <span>Ongoing</span>
            <span className={styles.tabCount}>{grouped.ongoing.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upcoming'}
            className={`${styles.tabBtn} ${activeTab === 'upcoming' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <span>Upcoming</span>
            <span className={styles.tabCount}>{grouped.upcoming.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'completed'}
            className={`${styles.tabBtn} ${activeTab === 'completed' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            <span>Done</span>
            <span className={styles.tabCount}>{grouped.completed.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('all')}
          >
            <span>All</span>
          </button>
        </div>
      </div>

      {/* ── Election Cards List ───────────────────────────────────── */}
      <div className={styles.listBody} role="list">
        {filteredList.length === 0 ? (
          <div className={styles.emptyState}>
            <span>No elections found matching your filter.</span>
          </div>
        ) : (
          filteredList.map((election) => {
            const state = getState(election.stateId);
            const party = state?.rulingParty ? getParty(state.rulingParty) : null;
            const isSelected = selectedStateId === election.stateId;
            const partyColor = state?.rulingParty
              ? DISPLAY_PARTY_COLORS[state.rulingParty] || party?.color || DISPLAY_PARTY_COLORS.DEFAULT
              : DISPLAY_PARTY_COLORS.DEFAULT;
            const statusConfig = ELECTION_STATUS_COLORS[election.status];
            const countdown = election.status === 'upcoming'
              ? daysUntil(election.windowStart, currentDate)
              : null;

            return (
              <div
                key={election.id}
                role="listitem"
                tabIndex={0}
                className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                onClick={() => onSelectState(election.stateId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectState(election.stateId);
                  }
                }}
                aria-label={`${state?.name || election.stateId}: ${election.status} election in ${
                  election.year
                }`}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.stateTitle}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: partyColor,
                        display: 'inline-block',
                      }}
                      title={party ? `Ruling: ${party.abbreviation}` : 'State color'}
                    />
                    <span>{state?.name || election.stateId}</span>
                    <span className={styles.codeBadge}>{election.stateId}</span>
                  </div>

                  <span
                    className={styles.statusPill}
                    style={{
                      backgroundColor: statusConfig.fill,
                      color: statusConfig.stroke,
                      border: `1px solid ${statusConfig.stroke}`,
                    }}
                  >
                    {election.status === 'ongoing' && <Vote size={11} />}
                    {election.status === 'upcoming' && <Clock size={11} />}
                    {election.status === 'completed' && <CheckCircle2 size={11} />}
                    {election.status.toUpperCase()}
                  </span>
                </div>

                <div className={styles.cardMeta}>
                  <div className={styles.dateRange}>
                    <Calendar size={12} />
                    <span>
                      {election.windowStart} – {election.windowEnd}
                    </span>
                  </div>

                  {countdown !== null && (
                    <span className={styles.countdownBadge}>
                      {countdown <= 0 ? 'Starts today' : `in ${countdown} days`}
                    </span>
                  )}
                </div>

                {/* Badges row for Demo or Unverified */}
                {(election.isDemo || election.verifyNote) && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                    {election.isDemo && <Badge variant="demo">Demo</Badge>}
                    {election.verifyNote && <Badge variant="unverified">Unverified</Badge>}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
