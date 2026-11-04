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
import { states } from '@/lib/data';
import { usePersistentState } from '@/lib/use-persistent-state';
import styles from './MapSection.module.css';

const VIEW_STORAGE_KEY = 'chunav_map_view_v1';
const STATE_STORAGE_KEY = 'chunav_selected_state_v1';
const mapViewModes: MapViewMode[] = ['ruling-party', 'alliance', 'elections', 'voter-segments'];

function isMapViewMode(value: unknown): value is MapViewMode {
  return typeof value === 'string' && mapViewModes.includes(value as MapViewMode);
}

function isSelectedStateId(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && states.some((state) => state.id === value));
}

export default function MapSection({
  initialDate = new Date(),
  initialViewMode = 'ruling-party',
  initialStateId = null,
  initialSegmentFilters = DEFAULT_SEGMENT_FILTERS,
  preferInitialViewMode = false,
  preferInitialStateId = false,
  selectedStateId: controlledSelectedStateId,
  onSelectedStateChange,
}: {
  initialDate?: Date;
  initialViewMode?: MapViewMode;
  initialStateId?: string | null;
  initialSegmentFilters?: VoterSegmentFilters;
  preferInitialViewMode?: boolean;
  preferInitialStateId?: boolean;
  selectedStateId?: string | null;
  onSelectedStateChange?: (stateId: string | null) => void;
}) {
  // The URL wins for shared links; otherwise restore the user's last map selection.
  const [viewMode, setViewMode] = usePersistentState(
    VIEW_STORAGE_KEY,
    initialViewMode,
    isMapViewMode,
    !preferInitialViewMode
  );
  const [storedSelectedStateId, setStoredSelectedStateId] = usePersistentState(
    STATE_STORAGE_KEY,
    initialStateId,
    isSelectedStateId,
    !preferInitialStateId
  );
  const selectedStateId = controlledSelectedStateId === undefined
    ? storedSelectedStateId
    : controlledSelectedStateId;
  const [currentDate, setCurrentDate] = useState<Date>(() => (
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true'
      ? new Date('2026-11-03T12:00:00')
      : initialDate
  ));
  const [sideTab, setSideTab] = useState<'details' | 'timeline' | null>(null);
  const activeSideTab = sideTab ?? (selectedStateId ? 'details' : 'timeline');
  const [isMobile, setIsMobile] = useState<boolean>(false);
  // Related segment filters update atomically and are shared by map and details views.
  const [segmentFilters, dispatchSegmentFilters] = useReducer(voterSegmentFilterReducer, initialSegmentFilters);

  const updateSelectedState = useCallback((stateId: string | null) => {
    if (controlledSelectedStateId === undefined) setStoredSelectedStateId(stateId);
    onSelectedStateChange?.(stateId);
  }, [controlledSelectedStateId, onSelectedStateChange, setStoredSelectedStateId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('view', viewMode);
    if (selectedStateId) url.searchParams.set('state', selectedStateId);
    else url.searchParams.delete('state');
    window.history.replaceState({}, '', url.toString());
  }, [selectedStateId, viewMode]);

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

  const handleSelectState = useCallback(
    (stateId: string) => {
      const next = stateId ? stateId : null;
      updateSelectedState(next);
      if (next) {
        setSideTab('details');
      }
    },
    [updateSelectedState]
  );

  const handleChangeViewMode = useCallback(
    (mode: MapViewMode) => {
      setViewMode(mode);
    },
    [setViewMode]
  );

  const handleCloseDetails = useCallback(() => {
    updateSelectedState(null);
    setSideTab('timeline');
  }, [updateSelectedState]);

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
                  aria-selected={activeSideTab === 'details'}
                  className={`${styles.sideTabBtn} ${
                    activeSideTab === 'details' ? styles.sideTabBtnActive : ''
                  }`}
                  onClick={() => setSideTab('details')}
                >
                  <Info size={14} aria-hidden="true" />
                  <span>State Details</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSideTab === 'timeline'}
                  className={`${styles.sideTabBtn} ${
                    activeSideTab === 'timeline' ? styles.sideTabBtnActive : ''
                  }`}
                  onClick={() => setSideTab('timeline')}
                >
                  <Vote size={14} aria-hidden="true" />
                  <span>All Elections</span>
                </button>
              </div>
            )}

            {/* Render Details Panel or Timeline */}
            {selectedStateId && activeSideTab === 'details' ? (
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
