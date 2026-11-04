'use client';

import { useEffect, useMemo, useReducer } from 'react';
import { Download } from 'lucide-react';
import { SegmentFilterControls } from '@/components/segments/SegmentFilterControls';
import {
  AGE_BANDS,
  getSegmentBreakdown,
  getStateSegmentMetrics,
  INCOME_BANDS,
  voterSegmentFilterReducer,
  type SegmentDimension,
  type VoterSegmentFilters,
} from '@/lib/voter-segments';
import type { State } from '@/types';
import styles from './VoterSegmentDashboard.module.css';

const chartDimensions: Array<{ dimension: SegmentDimension; title: string; order?: readonly string[] }> = [
  { dimension: 'ageBand', title: 'Age bands', order: AGE_BANDS },
  { dimension: 'incomeBand', title: 'Household income bands', order: INCOME_BANDS },
  { dimension: 'languageGroup', title: 'Language groups' },
  { dimension: 'areaType', title: 'Urban and rural', order: ['urban', 'rural'] },
];

function updateSegmentQuery(filters: VoterSegmentFilters) {
  const url = new URL(window.location.href);
  const values: Array<[string, string]> = [
    ['age', filters.ageBand],
    ['income', filters.incomeBand],
    ['language', filters.languageGroup],
    ['area', filters.areaType],
    ['metric', ''],
  ];
  for (const [key, value] of values) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState({}, '', url.toString());
}

function quoteCsv(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function VoterSegmentDashboard({
  initialFilters,
  states,
}: {
  initialFilters: VoterSegmentFilters;
  states: State[];
}) {
  const [filters, dispatch] = useReducer(voterSegmentFilterReducer, initialFilters);

  useEffect(() => updateSegmentQuery(filters), [filters]);

  // Chart and table data stay derived from one reducer-owned filter selection.
  const comparison = useMemo(() => (
    getStateSegmentMetrics(filters).sort((left, right) => left.stateId.localeCompare(right.stateId))
  ), [filters]);
  const charts = useMemo(() => chartDimensions.map(({ dimension, title, order }) => {
    const breakdown = getSegmentBreakdown(dimension, filters);
    const ordered = order
      ? order.map((key) => breakdown.find((item) => item.key === key)).filter((item) => item !== undefined)
      : breakdown;
    return { title, rows: ordered };
  }), [filters]);

  function exportCsv() {
    const rows = [
      ['State', 'Synthetic count', 'Synthetic total', 'Synthetic share'],
      ...comparison.map((metric) => [
        states.find((state) => state.id === metric.stateId)?.name ?? metric.stateId,
        String(metric.count),
        String(metric.totalCount),
        `${(metric.share * 100).toFixed(2)}%`,
      ]),
    ];
    const csv = rows.map((row) => row.map(quoteCsv).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'synthetic-voter-segments.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <section className={styles.root} aria-labelledby="segment-dashboard-title">
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Demo/Synthetic data</p>
          <h2 id="segment-dashboard-title">Illustrative voter segments</h2>
          <p>These generated aggregates do not represent actual electors, populations, or survey results.</p>
        </div>
      </header>
      <SegmentFilterControls filters={filters} dispatch={dispatch} includeMetric={false} />
      <div className={styles.chartGrid}>
        {charts.map(({ title, rows }) => {
          const maximum = Math.max(1, ...rows.map((row) => row.count));
          return (
            <section className={styles.panel} key={title}>
              <h3>{title}</h3>
              {rows.length ? (
                <div className={`${styles.chartRows} ${title === 'Language groups' ? styles.scrollRows : ''}`}>
                  {rows.map(({ key, count }) => (
                    <div className={styles.chartRow} key={key}>
                      <span>{key === 'lower-middle' ? 'Lower-middle' : key}</span>
                      <span className={styles.barTrack} aria-hidden="true">
                        <i style={{ width: `${(count / maximum) * 100}%` }} />
                      </span>
                      <strong>{new Intl.NumberFormat('en-IN').format(count)}</strong>
                    </div>
                  ))}
                </div>
              ) : <p className={styles.empty}>No synthetic records match these filters.</p>}
            </section>
          );
        })}
      </div>
      <section className={styles.panel}>
        <div className={styles.comparisonHeader}>
          <div>
            <h3>State comparison</h3>
            <p>Filtered synthetic totals by state and Union Territory.</p>
          </div>
          <button type="button" className={styles.exportButton} onClick={exportCsv}>
            <Download size={16} aria-hidden="true" /> Export filtered CSV
          </button>
        </div>
        <div className={styles.tableWrap} role="region" aria-label="Synthetic voter segment state comparison" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">State / UT</th><th scope="col">Synthetic count</th><th scope="col">Synthetic share</th></tr></thead>
            <tbody>
              {comparison.map((metric) => (
                <tr key={metric.stateId}>
                  <th scope="row">{states.find((state) => state.id === metric.stateId)?.name ?? metric.stateId}</th>
                  <td>{new Intl.NumberFormat('en-IN').format(metric.count)}</td>
                  <td>{new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 1 }).format(metric.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
