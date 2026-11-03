'use client';

/* ──────────────────────────────────────────────────────────────
 * IndiaMap.tsx — Interactive SVG India Map rendered with d3-geo.
 * Features:
 * - 3 view modes: "Ruling Party", "Alliance", "Elections"
 * - Reference state boundaries, attributed to the bundled GeoJSON source
 * - Clickable circle markers for tiny UTs with >= 44x44 touch targets
 * - State code labels (colour is never the only signal)
 * - Desktop hover tooltips + Keyboard accessible (Enter/Space/Esc)
 * - Active view legend with political neutrality disclaimer
 * ────────────────────────────────────────────────────────────── */

import React, { useMemo, useState, useRef, useCallback } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import type { FeatureCollection, Geometry, GeoJsonProperties } from 'geojson';
import { states, parties, getState, indiaGeoJson, getElectionsForState } from '@/lib/data';
import type { State, ElectionStatus } from '@/types';
import {
  MapViewMode,
  getStateFill,
  getElectionStrokeProps,
  DEFAULT_PARTY_COLOR,
  ALLIANCE_COLORS,
  ELECTION_STATUS_COLORS,
  TINY_UT_IDS,
} from './map-utils';
import styles from './IndiaMap.module.css';
import { Shield, Layers, Vote, Info, Plus, Minus, Move, Users } from 'lucide-react';

interface IndiaMapProps {
  selectedStateId: string | null;
  onSelectState: (stateId: string) => void;
  viewMode: MapViewMode;
  onChangeViewMode: (mode: MapViewMode) => void;
  currentDate?: Date;
}

interface TooltipData {
  state: State;
  x: number;
  y: number;
  electionStatus?: ElectionStatus;
}

// Width & height of the map SVG coordinate system
const SVG_WIDTH = 800;
const SVG_HEIGHT = 880;

export default function IndiaMap({
  selectedStateId,
  onSelectState,
  viewMode,
  onChangeViewMode,
  currentDate = new Date(),
}: IndiaMapProps) {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Projection and path generator
  const featureList = useMemo(() => {
    const geoData = indiaGeoJson as unknown as FeatureCollection<Geometry, GeoJsonProperties>;
    const projection = geoMercator().fitExtent(
      [
        [24, 24],
        [SVG_WIDTH - 24, SVG_HEIGHT - 24],
      ],
      geoData
    );
    const pathGen = geoPath().projection(projection);

    return geoData.features.map((feature) => {
      const id = (feature.id || feature.properties?.id) as string;
      const stateObj = getState(id);
      const centroid = pathGen.centroid(feature);
      const pathD = pathGen(feature) || '';

      return {
        feature,
        id,
        state: stateObj,
        centroid,
        pathD,
      };
    });
  }, []);

  // Compute election status for each state at currentDate
  const stateElectionStatusMap = useMemo(() => {
    const map = new Map<string, ElectionStatus | undefined>();
    for (const s of states) {
      const stateElections = getElectionsForState(s.id, currentDate);
      if (stateElections.length > 0) {
        // Pick ongoing if any, else upcoming if any, else latest completed
        const ongoing = stateElections.find((e) => e.status === 'ongoing');
        const upcoming = stateElections.find((e) => e.status === 'upcoming');
        const completed = stateElections[stateElections.length - 1];
        map.set(s.id, ongoing?.status || upcoming?.status || completed?.status);
      }
    }
    return map;
  }, [currentDate]);

  // Handle keyboard navigation on paths
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, stateId: string) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectState(stateId);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSelectState('');
      }
    },
    [onSelectState]
  );

  // Handle tooltip positioning
  const handleMouseMove = useCallback(
    (e: React.MouseEvent, stateObj?: State) => {
      if (!stateObj || !containerRef.current) {
        setTooltip(null);
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      setTooltip({
        state: stateObj,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        electionStatus: stateElectionStatusMap.get(stateObj.id),
      });
    },
    [stateElectionStatusMap]
  );

  const handleMouseLeave = useCallback(() => {
    setTooltip(null);
  }, []);

  // Tiny UT list for direct access and circle markers
  const tinyUTs = useMemo(() => {
    return TINY_UT_IDS.map((id) => {
      const stateObj = getState(id);
      const feat = featureList.find((f) => f.id === id);
      return {
        id,
        state: stateObj,
        centroid: feat?.centroid || [0, 0],
      };
    }).filter((u) => u.state !== undefined);
  }, [featureList]);

  return (
    <div className={styles.container} ref={containerRef}>
      {/* ── Map Header & View Mode Controls ─────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h2 className={styles.title}>
            <Layers size={18} aria-hidden="true" />
            Interactive Political & Electoral Map
          </h2>
          <span className={styles.subtitle}>
            Reference map boundaries • Select a state for details; verify election information with official sources
          </span>
        </div>

        {/* View Mode Toggle */}
        <div className={styles.viewToggle} role="group" aria-label="Map view mode">
          <button
            type="button"
            className={`${styles.toggleButton} ${
              viewMode === 'ruling-party' ? styles.toggleButtonActive : ''
            }`}
            onClick={() => onChangeViewMode('ruling-party')}
            aria-pressed={viewMode === 'ruling-party'}
          >
            <Shield size={14} aria-hidden="true" />
            Ruling Party
          </button>
          <button
            type="button"
            className={`${styles.toggleButton} ${
              viewMode === 'alliance' ? styles.toggleButtonActive : ''
            }`}
            onClick={() => onChangeViewMode('alliance')}
            aria-pressed={viewMode === 'alliance'}
          >
            <Layers size={14} aria-hidden="true" />
            Alliance
          </button>
          <button
            type="button"
            className={`${styles.toggleButton} ${
              viewMode === 'elections' ? styles.toggleButtonActive : ''
            }`}
            onClick={() => onChangeViewMode('elections')}
            aria-pressed={viewMode === 'elections'}
          >
            <Vote size={14} aria-hidden="true" />
            Elections
          </button>
          <button
            type="button"
            className={`${styles.toggleButton} ${
              viewMode === 'voter-segments' ? styles.toggleButtonActive : ''
            }`}
            onClick={() => onChangeViewMode('voter-segments')}
            aria-pressed={viewMode === 'voter-segments'}
          >
            <Users size={14} aria-hidden="true" />
            Voter segments
          </button>
        </div>
      </div>

      {/* ── Main SVG Map Viewport ────────────────────────────────── */}
      <div className={styles.mapViewport} onMouseLeave={handleMouseLeave}>
        <div className={styles.mapControls} role="group" aria-label="Map controls">
          <button type="button" onClick={() => setZoom((value) => Math.min(2.5, value + 0.2))} aria-label="Zoom in">
            <Plus size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setZoom((value) => Math.max(1, value - 0.2))} aria-label="Zoom out">
            <Minus size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setPan({ x: 0, y: 0 })} aria-label="Reset map position">
            <Move size={17} aria-hidden="true" />
          </button>
          <div className={styles.panControls} aria-label="Pan map">
            <button type="button" onClick={() => setPan((value) => ({ ...value, y: value.y - 36 }))} aria-label="Pan map up">↑</button>
            <button type="button" onClick={() => setPan((value) => ({ ...value, x: value.x - 36 }))} aria-label="Pan map left">←</button>
            <button type="button" onClick={() => setPan((value) => ({ ...value, y: value.y + 36 }))} aria-label="Pan map down">↓</button>
            <button type="button" onClick={() => setPan((value) => ({ ...value, x: value.x + 36 }))} aria-label="Pan map right">→</button>
          </div>
        </div>
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className={styles.svg}
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          role="region"
          aria-label="Map of India showing states and union territories"
        >
          <defs>
            {/* Pulsing ring filter for ongoing elections */}
            <filter id="glow-ongoing" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#EA580C" floodOpacity="0.7" />
            </filter>
          </defs>

          {/* Background water layer */}
          <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="transparent" />

          {/* ── State Polygons ───────────────────────────────────── */}
          <g id="states-layer">
            {featureList.map(({ id, state, pathD }) => {
              if (!pathD) return null;
              const isSelected = selectedStateId === id;
              const electionStatus = stateElectionStatusMap.get(id);
              const fill = getStateFill(state, viewMode, electionStatus);
              const strokeProps =
                viewMode === 'elections'
                  ? getElectionStrokeProps(electionStatus)
                  : {
                      stroke: isSelected ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.7)',
                      strokeWidth: isSelected ? 2.5 : 1,
                      strokeDasharray: 'none',
                    };

              return (
                <path
                  key={id}
                  id={`state-path-${id}`}
                  d={pathD}
                  fill={fill}
                  stroke={strokeProps.stroke}
                  strokeWidth={strokeProps.strokeWidth}
                  strokeDasharray={strokeProps.strokeDasharray}
                  className={`${styles.statePath} ${isSelected ? styles.stateSelected : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${state?.name || id}: ${
                    state?.rulingParty ? `Ruled by ${state.rulingParty}` : 'Union Territory'
                  }, ${electionStatus || 'No recent election'}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectState(id)}
                  onKeyDown={(e) => handleKeyDown(e, id)}
                  onMouseMove={(e) => handleMouseMove(e, state)}
                  onFocus={(e) => handleMouseMove(e as unknown as React.MouseEvent, state)}
                />
              );
            })}
          </g>

          {/* ── State Code Labels ─────────────────────────────────── */}
          <g id="labels-layer">
            {featureList.map(({ id, centroid }) => {
              // Hide labels for tiny UTs here as they have dedicated circle markers
              if (TINY_UT_IDS.includes(id)) return null;
              if (isNaN(centroid[0]) || isNaN(centroid[1])) return null;

              return (
                <text
                  key={`label-${id}`}
                  x={centroid[0]}
                  y={centroid[1]}
                  className={`${styles.stateLabel} ${selectedStateId === id ? styles.stateLabelSelected : ''}`}
                  aria-hidden="true"
                >
                  {id}
                </text>
              );
            })}
          </g>

          {/* ── Pulsing Indicators for Ongoing Elections ──────────── */}
          {viewMode === 'elections' && (
            <g id="ongoing-pulse-layer">
              {featureList.map(({ id, centroid }) => {
                const status = stateElectionStatusMap.get(id);
                if (status !== 'ongoing') return null;
                if (isNaN(centroid[0]) || isNaN(centroid[1])) return null;

                return (
                  <circle
                    key={`pulse-${id}`}
                    cx={centroid[0]}
                    cy={centroid[1]}
                    className={styles.pulseCircle}
                    aria-hidden="true"
                  />
                );
              })}
            </g>
          )}

          {viewMode === 'voter-segments' && (
            <div className={styles.segmentNotice}>
              <strong>Voter segment data is not available yet.</strong>
              <span>Age, income, language, and urban/rural segments are intentionally not estimated or inferred.</span>
              <label>
                Segment filter
                <select disabled aria-label="Voter segment filter unavailable">
                  <option>Waiting for a vetted, aggregate data source</option>
                </select>
              </label>
            </div>
          )}

          {/* ── Tiny UT Clickable Circle Markers ──────────────────── */}
          <g id="tiny-uts-layer">
            {tinyUTs.map(({ id, state, centroid }) => {
              if (isNaN(centroid[0]) || isNaN(centroid[1])) return null;
              const isSelected = selectedStateId === id;
              const electionStatus = stateElectionStatusMap.get(id);
              const fill = getStateFill(state, viewMode, electionStatus);

              return (
                <g
                  key={`ut-marker-${id}`}
                  transform={`translate(${centroid[0]}, ${centroid[1]})`}
                  className={styles.utMarkerGroup}
                  tabIndex={0}
                  role="button"
                  aria-label={`${state?.name}: ${id}, ${electionStatus || 'Union Territory'}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectState(id)}
                  onKeyDown={(e) => handleKeyDown(e, id)}
                  onMouseMove={(e) => handleMouseMove(e, state)}
                >
                  {/* Invisible 44x44 touch target */}
                  <rect x="-22" y="-22" width="44" height="44" fill="transparent" />

                  {/* Visible Marker Circle */}
                  <circle
                    r={isSelected ? 16 : 13}
                    fill={fill}
                    className={`${styles.utCircle} ${isSelected ? styles.stateSelected : ''}`}
                  />
                  <text className={styles.utLabel} aria-hidden="true">
                    {id}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* ── Desktop Floating Tooltip ──────────────────────────── */}
        {tooltip && (
          <div
            className={styles.tooltip}
            style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
            role="tooltip"
          >
            <div className={styles.tooltipTitle}>{tooltip.state.name}</div>
            <div className={styles.tooltipRow}>
              <span>Code:</span>
              <strong>{tooltip.state.id}</strong>
            </div>
            {tooltip.state.rulingParty && (
              <div className={styles.tooltipRow}>
                <span>Ruling Party:</span>
                <strong>{tooltip.state.rulingParty}</strong>
              </div>
            )}
            {tooltip.state.alliance && (
              <div className={styles.tooltipRow}>
                <span>Alliance:</span>
                <strong>{tooltip.state.alliance}</strong>
              </div>
            )}
            {tooltip.electionStatus && (
              <div className={styles.tooltipRow}>
                <span>Election:</span>
                <span
                  className={styles.tooltipBadge}
                  style={{
                    backgroundColor: ELECTION_STATUS_COLORS[tooltip.electionStatus].fill,
                    color: ELECTION_STATUS_COLORS[tooltip.electionStatus].stroke,
                    border: `1px solid ${ELECTION_STATUS_COLORS[tooltip.electionStatus].stroke}`,
                  }}
                >
                  {ELECTION_STATUS_COLORS[tooltip.electionStatus].label}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Quick-Select Pills for Tiny UTs ─────────────────────── */}
      <div className={styles.utQuickStrip} role="region" aria-label="Union Territories quick select">
        <span className={styles.utStripLabel}>UTs:</span>
        {tinyUTs.map(({ id, state }) => {
          if (!state) return null;
          const isSelected = selectedStateId === id;
          const electionStatus = stateElectionStatusMap.get(id);
          const color = getStateFill(state, viewMode, electionStatus);

          return (
            <button
              key={`pill-${id}`}
              type="button"
              className={`${styles.utPill} ${isSelected ? styles.utPillSelected : ''}`}
              onClick={() => onSelectState(id)}
              aria-pressed={isSelected}
            >
              <span className={styles.utPillDot} style={{ backgroundColor: color }} />
              <span>{state.name}</span> ({id})
            </button>
          );
        })}
      </div>

      {/* ── Map Legend ─────────────────────────────────────────── */}
      <div className={styles.legend} aria-label="Map color legend">
        {viewMode === 'ruling-party' && (
          <div className={styles.legendGrid}>
            {parties.map((p) => {
              const displayColor = p.color;
              return (
                <div key={p.id} className={styles.legendItem}>
                  <span className={styles.legendColorBox} style={{ backgroundColor: displayColor }} />
                  <span>
                    <strong>{p.abbreviation}</strong> ({p.name})
                  </span>
                </div>
              );
            })}
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{ backgroundColor: DEFAULT_PARTY_COLOR }}
              />
              <span>Other / President&apos;s Rule</span>
            </div>
          </div>
        )}

        {viewMode === 'alliance' && (
          <div className={styles.legendGrid}>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{ backgroundColor: ALLIANCE_COLORS.NDA }}
              />
              <span>
                <strong>NDA</strong> (National Democratic Alliance)
              </span>
            </div>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{ backgroundColor: ALLIANCE_COLORS.INDIA }}
              />
              <span>
                <strong>INDIA</strong> (Indian National Developmental Inclusive Alliance)
              </span>
            </div>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{ backgroundColor: ALLIANCE_COLORS.Other }}
              />
              <span>
                <strong>Other / Unaligned</strong>
              </span>
            </div>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{ backgroundColor: ALLIANCE_COLORS.NONE }}
              />
              <span>
                <strong>None / President&apos;s Rule</strong>
              </span>
            </div>
          </div>
        )}

        {viewMode === 'elections' && (
          <div className={styles.legendGrid}>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{
                  backgroundColor: ELECTION_STATUS_COLORS.ongoing.fill,
                  borderColor: ELECTION_STATUS_COLORS.ongoing.stroke,
                }}
              />
              <span>
                <strong>Ongoing Election</strong> (Pulsing ring active)
              </span>
            </div>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{
                  backgroundColor: ELECTION_STATUS_COLORS.upcoming.fill,
                  borderColor: ELECTION_STATUS_COLORS.upcoming.stroke,
                  borderStyle: 'dashed',
                }}
              />
              <span>
                <strong>Upcoming Election</strong> (Dashed outline)
              </span>
            </div>
            <div className={styles.legendItem}>
              <span
                className={styles.legendColorBox}
                style={{
                  backgroundColor: ELECTION_STATUS_COLORS.completed.fill,
                  borderColor: ELECTION_STATUS_COLORS.completed.stroke,
                }}
              />
              <span>
                <strong>Recently Completed</strong> (Solid outline)
              </span>
            </div>
          </div>
        )}

        {/* Political Neutrality Disclaimer (Requirement 3.8) */}
        <div className={styles.legendDisclaimer}>
          <Info size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} />
          Party colours and alliance designations are displayed solely for map visual identification.
          ChunavSaathi is politically neutral and does not endorse, rank, or recommend any party,
          coalition, or candidate.
        </div>
      </div>
      <p className={styles.mapAttribution}>
        Boundary source:{' '}
        <a href="https://github.com/adarshbiradar/maps-geojson" target="_blank" rel="noopener noreferrer">
          adarshbiradar/maps-geojson
        </a>
        . The project attribution notes describe its licence as open-source / public-domain educational use (MIT-compatible); verify the upstream licence before reuse.
      </p>
    </div>
  );
}
