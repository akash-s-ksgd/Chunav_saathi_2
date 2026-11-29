'use client';

/* ──────────────────────────────────────────────────────────────
 * StateDetailsPanel.tsx — Detailed information panel for selected state.
 * Displays state metadata, political leadership, upcoming/ongoing
 * election status, booth counts, and official ECI portal links.
 * ────────────────────────────────────────────────────────────── */

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  getState,
  getParty,
  getElectionsForState,
  daysUntil,
  getElectors,
} from '@/lib/data';
import {
  getPartyColor,
  DEFAULT_PARTY_COLOR,
  ELECTION_STATUS_COLORS,
} from './map-utils';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Badge } from '@/components/ui/Badge';
import {
  ExternalLink,
  Calendar,
  AlertTriangle,
  Building2,
  Users,
  Vote,
  X,
  MapPin,
  Clock,
} from 'lucide-react';
import {
  formatSegmentMetric,
  getStateSegmentMetrics,
  SYNTHETIC_DATA_NOTICE,
  type VoterSegmentFilters,
} from '@/lib/voter-segments';
import styles from './StateDetailsPanel.module.css';

interface StateDetailsPanelProps {
  stateId: string | null;
  onClose: () => void;
  currentDate?: Date;
  isMobile?: boolean;
  segmentFilters: VoterSegmentFilters;
  showSegmentData: boolean;
}

export default function StateDetailsPanel({
  stateId,
  onClose,
  currentDate = new Date(),
  isMobile = false,
  segmentFilters,
  showSegmentData,
}: StateDetailsPanelProps) {
  const state = useMemo(() => {
    return stateId ? getState(stateId) : null;
  }, [stateId]);

  const party = useMemo(() => {
    return state?.rulingParty ? getParty(state.rulingParty) : null;
  }, [state]);

  const elections = useMemo(() => {
    return stateId ? getElectionsForState(stateId, currentDate) : [];
  }, [stateId, currentDate]);

  const primaryElection = useMemo(() => {
    if (elections.length === 0) return null;
    const ongoing = elections.find((e) => e.status === 'ongoing');
    if (ongoing) return ongoing;
    const upcoming = elections.find((e) => e.status === 'upcoming');
    if (upcoming) return upcoming;
    return elections[elections.length - 1];
  }, [elections]);

  const partyDisplayColor = useMemo(() => {
    return state?.rulingParty ? getPartyColor(state.rulingParty) : DEFAULT_PARTY_COLOR;
  }, [state]);
  const segmentMetric = useMemo(() => (
    stateId ? getStateSegmentMetrics(segmentFilters).find((metric) => metric.stateId === stateId) : undefined
  ), [segmentFilters, stateId]);

  const electors = useMemo(() => {
    return stateId ? getElectors(stateId) : null;
  }, [stateId]);

  if (!state) return null;

  const panelContent = (
    <div className={styles.contentBody}>
      <Link href={`/states/${state.id}`} className={styles.statePageLink}>
        View {state.name} state page
      </Link>

      {showSegmentData && segmentMetric && (
        <div className={styles.section}>
          <span className={styles.sectionTitle}>Voter segment demo</span>
          <div className={styles.infoCard}>
            <strong>{formatSegmentMetric(segmentMetric.count, segmentMetric.share, segmentFilters.metric)}</strong>
            <span className={styles.value}>
              {segmentFilters.metric === 'share' ? 'Share of synthetic electors' : 'Synthetic elector count'}
            </span>
            <span className={styles.disclaimerText}>{SYNTHETIC_DATA_NOTICE}</span>
          </div>
        </div>
      )}

      {/* ── Governance & Leadership Section ──────────────────────── */}
      <div className={styles.section}>
        <span className={styles.sectionTitle}>Governance & Assembly</span>
        <div className={styles.infoCard}>
          <div className={styles.row}>
            <span className={styles.label}>Ruling Party:</span>
            {party ? (
              <span
                className={styles.partyBadge}
                style={{ backgroundColor: partyDisplayColor }}
              >
                {party.abbreviation} ({party.name})
              </span>
            ) : (
              <span className={styles.value}>President&apos;s Rule / Vacant</span>
            )}
          </div>

          {state.alliance && (
            <div className={styles.row}>
              <span className={styles.label}>Coalition / Alliance:</span>
              <span className={styles.value}>{state.alliance}</span>
            </div>
          )}

          {state.chiefMinister && (
            <div className={styles.row}>
              <span className={styles.label}>Chief Minister:</span>
              <span className={styles.value}>{state.chiefMinister}</span>
            </div>
          )}

          <div className={styles.row}>
            <span className={styles.label}>Assembly Seats:</span>
            <span className={styles.value}>
              <Users size={14} style={{ display: 'inline', marginRight: 4 }} />
              {state.assemblySeats} constituencies
            </span>
          </div>

          <div className={styles.row}>
            <span className={styles.label}>Last Election:</span>
            <span className={styles.value}>
              {state.lastElectionYear ? state.lastElectionYear : 'N/A'}
            </span>
          </div>

          <div className={styles.row}>
            <span className={styles.label}>Next Due Year:</span>
            <span className={styles.value}>
              {state.nextDueYear ? state.nextDueYear : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Election Window & Status Section ─────────────────────── */}
      <div className={styles.section}>
        <span className={styles.sectionTitle}>Election Timeline</span>
        {primaryElection ? (
          <div className={styles.electionCard}>
            <div className={styles.statusHeader}>
              <span
                className={styles.statusBadge}
                style={{
                  backgroundColor: ELECTION_STATUS_COLORS[primaryElection.status].fill,
                  color: ELECTION_STATUS_COLORS[primaryElection.status].stroke,
                  border: `1px solid ${ELECTION_STATUS_COLORS[primaryElection.status].stroke}`,
                }}
              >
                <Vote size={13} />
                {ELECTION_STATUS_COLORS[primaryElection.status].label}
              </span>

              {primaryElection.isDemo && (
                <Badge variant="demo">Demo Data</Badge>
              )}

              {primaryElection.verifyNote && (
                <Badge variant="unverified">Unverified</Badge>
              )}
            </div>

            <div className={styles.row}>
              <span className={styles.label}>Type & Year:</span>
              <span className={styles.value}>
                {primaryElection.type === 'assembly' ? 'Legislative Assembly' : 'General Lok Sabha'}{' '}
                ({primaryElection.year})
              </span>
            </div>

            <div className={styles.row}>
              <span className={styles.label}>Window Dates:</span>
              <span className={styles.value}>
                <Calendar size={13} style={{ display: 'inline', marginRight: 4 }} />
                {primaryElection.windowStart} to {primaryElection.windowEnd}
              </span>
            </div>

            {primaryElection.status === 'upcoming' && (
              <div className={styles.row}>
                <span className={styles.label}>Countdown:</span>
                <span className={styles.value} style={{ color: 'var(--color-primary)' }}>
                  <Clock size={13} style={{ display: 'inline', marginRight: 4 }} />
                  Voting starts in {daysUntil(primaryElection.windowStart, currentDate)} days
                </span>
              </div>
            )}

            {!primaryElection.officialScheduleAnnounced && (
              <div className={styles.unannouncedNotice}>
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>Expected window, not yet announced by ECI</span>
              </div>
            )}

            {primaryElection.verifyNote && (
              <div className={styles.unannouncedNotice}>
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{primaryElection.verifyNote}</span>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.infoCard}>
            <span style={{ color: 'var(--color-text-tertiary)', fontSize: '0.8125rem' }}>
              No scheduled or ongoing elections recorded for this state.
            </span>
          </div>
        )}
      </div>

      {/* ── ECI 2024 Elector Data ─────────────────────────────────── */}
      {electors && (
        <div className={styles.section}>
          <span className={styles.sectionTitle}>Electoral Roll 2024 (ECI)</span>
          <div className={styles.electorGrid}>
            <div className={styles.electorCard}>
              <span className={styles.electorLabel}>Polling Stations</span>
              <span className={styles.electorValue}>{electors.pollingStations.toLocaleString('en-IN')}</span>
            </div>
            <div className={styles.electorCard}>
              <span className={styles.electorLabel}>General Electors</span>
              <span className={styles.electorValue}>{electors.generalElectors.total.toLocaleString('en-IN')}</span>
              <span className={styles.electorBreakdown}>
                ♂ {electors.generalElectors.male.toLocaleString('en-IN')} | ♀ {electors.generalElectors.female.toLocaleString('en-IN')}
                {electors.generalElectors.thirdGender > 0 && ` | ⚧ ${electors.generalElectors.thirdGender}`}
              </span>
            </div>
            <div className={styles.electorCard}>
              <span className={styles.electorLabel}>Overseas Electors</span>
              <span className={styles.electorValue}>{electors.overseasElectors.total.toLocaleString('en-IN')}</span>
              <span className={styles.electorBreakdown}>
                ♂ {electors.overseasElectors.male.toLocaleString('en-IN')} | ♀ {electors.overseasElectors.female.toLocaleString('en-IN')}
                {electors.overseasElectors.thirdGender > 0 && ` | ⚧ ${electors.overseasElectors.thirdGender}`}
              </span>
            </div>
            <div className={styles.electorCard}>
              <span className={styles.electorLabel}>Service Electors</span>
              <span className={styles.electorValue}>{electors.serviceElectors.total.toLocaleString('en-IN')}</span>
              <span className={styles.electorBreakdown}>
                ♂ {electors.serviceElectors.male.toLocaleString('en-IN')} | ♀ {electors.serviceElectors.female.toLocaleString('en-IN')}
                {electors.serviceElectors.thirdGender > 0 && ` | ⚧ ${electors.serviceElectors.thirdGender}`}
              </span>
            </div>
            <div className={styles.electorCardTotal}>
              <span className={styles.electorLabel}>Total Electors</span>
              <span className={styles.electorValueTotal}>{electors.totalElectors.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <p className={styles.disclaimerText}>
            Source: {electors.source} (Qualifying date: 01.01.2024)
          </p>
        </div>
      )}

      {/* ── Polling Booths in ChunavSaathi Data ───────────────────── */}
      <div className={styles.section}>
        <span className={styles.sectionTitle}>Local Polling Booths</span>
        <div className={styles.infoCard}>
          <span className={styles.value}>No verified polling-booth dataset is connected.</span>
          <Link href="/booths" className={styles.boothLink}>
            <Building2 size={14} aria-hidden="true" />
            Search booth information
          </Link>
        </div>
      </div>

      {/* ── Official ECI Portal Link (Requirement 3.5) ───────────── */}
      <div className={styles.section}>
        <a
          href={state.eciUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.eciButton}
          aria-label={`Open official Election Commission portal for ${state.name} in a new tab`}
        >
          <span>Visit Official State CEO Portal</span>
          <ExternalLink size={16} aria-hidden="true" />
        </a>
        <p className={styles.disclaimerText}>
          External link to official State Chief Electoral Officer (CEO) / Election Commission of India site.
        </p>
      </div>
    </div>
  );

  // If mobile, wrap in BottomSheet
  if (isMobile) {
    return (
      <BottomSheet
        isOpen={Boolean(stateId)}
        onClose={onClose}
        title={state.name}
        subtitle={`${state.type === 'state' ? 'State' : 'Union Territory'} • Capital: ${state.capital}`}
        badge={
          state.rulingParty ? (
            <span
              className={styles.partyBadge}
              style={{ backgroundColor: partyDisplayColor, fontSize: '0.6875rem' }}
            >
              {state.rulingParty}
            </span>
          ) : undefined
        }
      >
        {panelContent}
      </BottomSheet>
    );
  }

  // Desktop side panel
  return (
    <aside
      className={styles.desktopPanel}
      aria-label={`Details for ${state.name}`}
      role="region"
    >
      <div className={styles.panelHeader}>
        <div className={styles.titleArea}>
          <h3 className={styles.stateName}>{state.name}</h3>
          <div className={styles.stateMeta}>
            <MapPin size={12} />
            <span>{state.type === 'state' ? 'State' : 'Union Territory'}</span>
            <span>•</span>
            <span>Capital: {state.capital}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={styles.closeButton}
          aria-label="Close state details"
        >
          <X size={18} />
        </button>
      </div>

      {panelContent}
    </aside>
  );
}
