'use client';

/* ──────────────────────────────────────────────────────────────
 * MapSection.tsx — Container component for the India Map feature.
 * Coordinates:
 * - IndiaMap interactive SVG component
 * - SynchronizedElectionsList
 * - StateDetailsPanel (desktop panel + mobile BottomSheet)
 * - DemoClockControl (simulated clock for demo evaluations)
 * - URL query parameter synchronization & localStorage persistence (Q15)
 * ────────────────────────────────────────────────────────────── */

import React, { useState, useEffect, useCallback, useReducer } from 'react';
import MapView from './MapView';
import StateDetailsPanel from './StateDetailsPanel';
import SynchronizedElectionsList from './SynchronizedElectionsList';
import DemoClockControl from './DemoClockControl';
import type { MapViewMode } from './map-utils';
import { Info, Vote } from 'lucide-react';
import {
  DEFAULT_SEGMENT_FILTERS,
  voterSegmentFilterReducer,
  type VoterSegmentFilters,
} from '@/lib/voter-segments';
import styles from './MapSection.module.css';

const VIEW_STORAGE_KEY = 'chunav_map_view_v1';
const STATE_STORAGE_KEY = 'chunav_selected_state_v1';

export default function MapSection({
  initialDate = new Date(),
  initialViewMode = 'ruling-party',
  initialStateId = null,
  initialSegmentFilters = DEFAULT_SEGMENT_FILTERS,
}: {
  initialDate?: Date;
  initialViewMode?: MapViewMode;
  initialStateId?: string | null;
  initialSegmentFilters?: VoterSegmentFilters;
}) {
  const [viewMode, setViewMode] = useState<MapViewMode>(initialViewMode);
  const [selectedStateId, setSelectedStateId] = useState<string | null>(initialStateId);
  const [currentDate, setCurrentDate] = useState<Date>(() => (
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true'
      ? new Date('2026-11-03T12:00:00')
      : initialDate
  ));
  const [sideTab, setSideTab] = useState<'details' | 'timeline'>(initialStateId ? 'details' : 'timeline');
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [segmentFilters, dispatchSegmentFilters] = useReducer(voterSegmentFilterReducer, initialSegmentFilters);

  // Detect mobile viewport (< 1024px)
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Filters are shareable and also supply the same context to the assistant.
  useEffect(() => {
    const url = new URL(window.location.href);
    const params: Array<[string, string]> = [
      ['age', segmentFilters.ageBand],
      ['income', segmentFilters.incomeBand],
      ['language', segmentFilters.languageGroup],
      ['area', segmentFilters.areaType],
      ['metric', segmentFilters.metric === 'count' ? '' : segmentFilters.metric],
    ];
    for (const [key, value] of params) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState({}, '', url.toString());
  }, [segmentFilters]);

  // Sync state changes to URL query parameters & localStorage (Q15)
  const updateUrlAndStorage = useCallback((newView: MapViewMode, newState: string | null) => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, newView);
      if (newState) {
        localStorage.setItem(STATE_STORAGE_KEY, newState);
      } else {
        localStorage.removeItem(STATE_STORAGE_KEY);
      }

      const url = new URL(window.location.href);
      url.searchParams.set('view', newView);
      if (newState) {
        url.searchParams.set('state', newState);
      } else {
        url.searchParams.delete('state');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore localStorage/URL errors
    }
  }, []);

  const handleSelectState = useCallback(
    (stateId: string) => {
      const next = stateId ? stateId : null;
      setSelectedStateId(next);
      if (next) {
        setSideTab('details');
      }
      updateUrlAndStorage(viewMode, next);
    },
    [viewMode, updateUrlAndStorage]
  );

  const handleChangeViewMode = useCallback(
    (mode: MapViewMode) => {
      setViewMode(mode);
      updateUrlAndStorage(mode, selectedStateId);
    },
    [selectedStateId, updateUrlAndStorage]
  );

  const handleCloseDetails = useCallback(() => {
    setSelectedStateId(null);
    setSideTab('timeline');
    updateUrlAndStorage(viewMode, null);
  }, [viewMode, updateUrlAndStorage]);

  return (
    <section className={styles.section} aria-label="Electoral map and live status">
      {/* ── Demo Clock Simulator (Only active when NEXT_PUBLIC_DEMO_MODE=true) ─ */}
      <DemoClockControl currentDate={currentDate} onChangeDate={setCurrentDate} />

      {/* ── Responsive Grid ────────────────────────────────────────── */}
      <div className={styles.layoutGrid}>
        {/* Main Map Column */}
        <div className={styles.mapCol}>
          <MapView
            selectedStateId={selectedStateId}
            onSelectState={handleSelectState}
            viewMode={viewMode}
            onChangeViewMode={handleChangeViewMode}
            currentDate={currentDate}
            segmentFilters={segmentFilters}
            dispatchSegmentFilters={dispatchSegmentFilters}
          />
        </div>

        {/* Desktop Side Column */}
        {!isMobile && (
          <div className={styles.sideCol}>
            {/* If a state is selected, offer a toggle between State Details and Timeline */}
            {selectedStateId && (
              <div className={styles.sideTabSwitch} role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={sideTab === 'details'}
                  className={`${styles.sideTabBtn} ${
                    sideTab === 'details' ? styles.sideTabBtnActive : ''
                  }`}
                  onClick={() => setSideTab('details')}
                >
                  <Info size={14} aria-hidden="true" />
                  <span>State Details</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sideTab === 'timeline'}
                  className={`${styles.sideTabBtn} ${
                    sideTab === 'timeline' ? styles.sideTabBtnActive : ''
                  }`}
                  onClick={() => setSideTab('timeline')}
                >
                  <Vote size={14} aria-hidden="true" />
                  <span>All Elections</span>
                </button>
              </div>
            )}

            {/* Render Details Panel or Timeline */}
            {selectedStateId && sideTab === 'details' ? (
              <StateDetailsPanel
                stateId={selectedStateId}
                onClose={handleCloseDetails}
                currentDate={currentDate}
                isMobile={false}
                segmentFilters={segmentFilters}
                showSegmentData={viewMode === 'voter-segments'}
              />
            ) : (
              <SynchronizedElectionsList
                selectedStateId={selectedStateId}
                onSelectState={handleSelectState}
                currentDate={currentDate}
              />
            )}
          </div>
        )}
      </div>

      {/* Mobile BottomSheet for State Details */}
      {isMobile && selectedStateId && (
        <StateDetailsPanel
          stateId={selectedStateId}
          onClose={handleCloseDetails}
          currentDate={currentDate}
          isMobile={true}
          segmentFilters={segmentFilters}
          showSegmentData={viewMode === 'voter-segments'}
        />
      )}

      {/* Mobile Synchronized List sits below the map */}
      {isMobile && (
        <div style={{ width: '100%', marginTop: '1rem' }}>
          <SynchronizedElectionsList
            selectedStateId={selectedStateId}
            onSelectState={handleSelectState}
            currentDate={currentDate}
          />
        </div>
      )}
    </section>
  );
}
