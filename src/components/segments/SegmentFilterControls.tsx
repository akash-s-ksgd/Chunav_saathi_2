'use client';

import {
  AGE_BANDS,
  AREA_TYPES,
  INCOME_BANDS,
  languageGroups,
  SYNTHETIC_DATA_NOTICE,
  type SegmentFilterAction,
  type VoterSegmentFilters,
} from '@/lib/voter-segments';
import styles from './SegmentFilterControls.module.css';

const incomeLabels: Record<(typeof INCOME_BANDS)[number], string> = {
  low: 'Low',
  'lower-middle': 'Lower-middle',
  middle: 'Middle',
  upper: 'Upper',
};

export function SegmentFilterControls({
  filters,
  dispatch,
  includeMetric = true,
}: {
  filters: VoterSegmentFilters;
  dispatch: (action: SegmentFilterAction) => void;
  includeMetric?: boolean;
}) {
  return (
    <div className={styles.root}>
      <div className={styles.filters}>
        <label>
          Age band
          <select
            value={filters.ageBand}
            onChange={(event) => dispatch({ type: 'set', key: 'ageBand', value: event.target.value })}
          >
            <option value="">All ages</option>
            {AGE_BANDS.map((band) => <option key={band} value={band}>{band}</option>)}
          </select>
        </label>
        <label>
          Household income band
          <select
            value={filters.incomeBand}
            onChange={(event) => dispatch({ type: 'set', key: 'incomeBand', value: event.target.value })}
          >
            <option value="">All income bands</option>
            {INCOME_BANDS.map((band) => <option key={band} value={band}>{incomeLabels[band]}</option>)}
          </select>
        </label>
        <label>
          Language group
          <select
            value={filters.languageGroup}
            onChange={(event) => dispatch({ type: 'set', key: 'languageGroup', value: event.target.value })}
          >
            <option value="">All language groups</option>
            {languageGroups.map((language) => <option key={language} value={language}>{language}</option>)}
          </select>
        </label>
        <label>
          Area type
          <select
            value={filters.areaType}
            onChange={(event) => dispatch({ type: 'set', key: 'areaType', value: event.target.value })}
          >
            <option value="">Urban and rural</option>
            {AREA_TYPES.map((area) => <option key={area} value={area}>{area === 'urban' ? 'Urban' : 'Rural'}</option>)}
          </select>
        </label>
        {includeMetric && (
          <label>
            Map metric
            <select
              value={filters.metric}
              onChange={(event) => dispatch({ type: 'set', key: 'metric', value: event.target.value })}
            >
              <option value="count">Synthetic elector count</option>
              <option value="share">Share of synthetic electors</option>
            </select>
          </label>
        )}
        <button type="button" onClick={() => dispatch({ type: 'reset' })}>
          Clear segment filters
        </button>
      </div>
      <p className={styles.notice}><strong>Demo/Synthetic data.</strong> {SYNTHETIC_DATA_NOTICE}</p>
    </div>
  );
}
