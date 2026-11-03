'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, FilterX } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import type { ComplaintCategory, ComplaintStatus, State } from '@/types';
import styles from './AnalyticsDashboard.module.css';

export interface AnalyticsFilters {
  status: string;
  category: string;
  state: string;
  from: string;
  to: string;
}

interface AnalyticsResult {
  count: number;
  limited: boolean;
  byStatus: Record<ComplaintStatus, number>;
  complaints: Array<{
    id: string;
    category: ComplaintCategory;
    stateId: string;
    status: ComplaintStatus;
    createdAt: string;
  }>;
}

const categories: Array<{ value: ComplaintCategory; label: string }> = [
  { value: 'booth-issue', label: 'Polling place issue' },
  { value: 'voter-id', label: 'Voter ID' },
  { value: 'intimidation', label: 'Intimidation' },
  { value: 'misinformation', label: 'Misinformation' },
  { value: 'accessibility', label: 'Accessibility' },
  { value: 'other', label: 'Other' },
];

const statuses: Array<{ value: ComplaintStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'in-review', label: 'In review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

function updateQuery(filters: AnalyticsFilters) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState({}, '', url.toString());
}

function quoteCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function AnalyticsDashboard({ initialFilters, states }: { initialFilters: AnalyticsFilters; states: State[] }) {
  const { user, loading: authLoading } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState<AnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authError, setAuthError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    updateQuery(filters);
  }, [filters]);

  useEffect(() => {
    if (authLoading || !user) return;
    const controller = new AbortController();
    const query = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value) as Array<[string, string]>
    );
    fetch(`/api/analytics?${query}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as AnalyticsResult & { error?: string; code?: string };
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            setAuthError(body.error ?? 'Please sign in with a verified account to view your analytics.');
          } else {
            setError(body.error ?? 'Analytics could not be loaded. Please try again.');
          }
          setResult(null);
          return;
        }
        setError('');
        setAuthError('');
        setResult(body);
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setError('Analytics could not be loaded. Please try again.');
        setResult(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [authLoading, user, filters, retry]);

  const categoryCounts = useMemo(() => categories.map(({ value, label }) => ({
    label,
    count: result?.complaints.filter((complaint) => complaint.category === value).length ?? 0,
  })), [result]);
  const highestCount = Math.max(1, ...categoryCounts.map((item) => item.count));

  function changeFilter(key: keyof AnalyticsFilters, value: string) {
    setLoading(true);
    setError('');
    setAuthError('');
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    setLoading(true);
    setError('');
    setAuthError('');
    setFilters({ status: '', category: '', state: '', from: '', to: '' });
  }

  function retryRequest() {
    setLoading(true);
    setError('');
    setAuthError('');
    setRetry((value) => value + 1);
  }

  function exportCsv() {
    if (!result) return;
    const rows = [
      ['Complaint ID', 'Category', 'State', 'Status', 'Created at'],
      ...result.complaints.map((complaint) => [
        complaint.id,
        categories.find((category) => category.value === complaint.category)?.label ?? complaint.category,
        states.find((state) => state.id === complaint.stateId)?.name ?? complaint.stateId,
        complaint.status,
        complaint.createdAt,
      ]),
    ];
    const csv = rows.map((row) => row.map(quoteCsv).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'my-complaint-analytics.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  if (authLoading) {
    return <div className={styles.stateMessage} role="status">Checking your sign-in…</div>;
  }

  if (!user) {
    return (
      <section className={styles.stateMessage}>
        <h2>Sign in to view your analytics</h2>
        <p>Your complaint activity is private and is only available to you after signing in with a verified account.</p>
        <Link href="/login?returnTo=%2Fanalytics">Sign in</Link>
      </section>
    );
  }

  if (authError) {
    return (
      <section className={styles.stateMessage} role="alert">
        <h2>Verified sign-in required</h2>
        <p>{authError}</p>
        <Link href="/login?returnTo=%2Fanalytics">Continue to sign in</Link>
      </section>
    );
  }

  return (
    <div className={styles.dashboard}>
      <section className={styles.demographics}>
        <div>
          <h2>Voter segment filters</h2>
          <p>Age, income, language-group, and urban/rural breakdowns are unavailable: this app has no verified aggregate dataset for these segments.</p>
        </div>
        <div className={styles.unavailableFilters} aria-label="Unavailable voter segment filters">
          <label>Age group<select disabled><option>Unavailable</option></select></label>
          <label>Income<select disabled><option>Unavailable</option></select></label>
          <label>Language group<select disabled><option>Unavailable</option></select></label>
          <label>Area type<select disabled><option>Unavailable</option></select></label>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="complaint-filters-title">
        <div className={styles.panelTitle}>
          <div><h2 id="complaint-filters-title">Your complaints</h2><p>Filters apply to your own complaint records only.</p></div>
          <button type="button" className={styles.secondaryButton} onClick={clearFilters}><FilterX size={16} /> Clear filters</button>
        </div>
        <div className={styles.filters}>
          <label>Status<select value={filters.status} onChange={(event) => changeFilter('status', event.target.value)}>
            <option value="">All statuses</option>{statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select></label>
          <label>Category<select value={filters.category} onChange={(event) => changeFilter('category', event.target.value)}>
            <option value="">All categories</option>{categories.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
          </select></label>
          <label>State or UT<select value={filters.state} onChange={(event) => changeFilter('state', event.target.value)}>
            <option value="">All states &amp; UTs</option>{states.map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
          </select></label>
          <label>From<input type="date" value={filters.from} onChange={(event) => changeFilter('from', event.target.value)} /></label>
          <label>To<input type="date" value={filters.to} onChange={(event) => changeFilter('to', event.target.value)} /></label>
        </div>
      </section>

      {error && <section className={styles.errorMessage} role="alert"><p>{error}</p><button type="button" onClick={retryRequest}>Try again</button></section>}
      {(loading || (!result && !error)) && <div className={styles.stateMessage} role="status">Loading your complaint activity…</div>}
      {!loading && result && (
        <>
          <section className={styles.kpis} aria-label="Complaint summary">
            {statuses.map((status) => (
              <article className={styles.kpi} key={status.value}>
                <span>{status.label}</span><strong>{result.byStatus[status.value]}</strong>
              </article>
            ))}
          </section>
          <div className={styles.contentGrid}>
            <section className={styles.panel}>
              <h2>Complaints by category</h2>
              {result.count ? <div className={styles.chart} role="img" aria-label="Bar chart showing your complaints by category">
                {categoryCounts.filter((item) => item.count).map((item) => (
                  <div className={styles.chartRow} key={item.label}>
                    <span>{item.label}</span><div className={styles.barTrack}><i style={{ width: `${(item.count / highestCount) * 100}%` }} /></div><strong>{item.count}</strong>
                  </div>
                ))}
              </div> : <p className={styles.muted}>No complaints match these filters.</p>}
            </section>
            <section className={styles.panel}>
              <div className={styles.panelTitle}>
                <div><h2>Filtered records</h2><p>{result.count} record{result.count === 1 ? '' : 's'}{result.limited ? ' (first 500 shown)' : ''}</p></div>
                <button type="button" className={styles.secondaryButton} disabled={!result.count} onClick={exportCsv}><Download size={16} /> Export CSV</button>
              </div>
              {result.count ? <ul className={styles.recordList}>
                {result.complaints.map((complaint) => (
                  <li key={complaint.id}>
                    <strong>{categories.find((category) => category.value === complaint.category)?.label ?? complaint.category}</strong>
                    <span>{states.find((state) => state.id === complaint.stateId)?.name ?? complaint.stateId} · {complaint.status}</span>
                    <time dateTime={complaint.createdAt}>{complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : 'Date unavailable'}</time>
                  </li>
                ))}
              </ul> : <div className={styles.emptyState}><h3>No complaint data yet</h3><p>File a complaint to see your personal activity here.</p><Link href="/complaints/new">File a complaint</Link></div>}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
