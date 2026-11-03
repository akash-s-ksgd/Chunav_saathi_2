'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { ComplaintCategory, ComplaintStatus, State } from '@/types';
import styles from './AdminDashboard.module.css';

const statuses: ComplaintStatus[] = ['pending', 'in-review', 'resolved', 'rejected'];
const categories: ComplaintCategory[] = ['booth-issue', 'voter-id', 'intimidation', 'misinformation', 'accessibility', 'other'];

interface AdminComplaint {
  id: string;
  category: ComplaintCategory;
  stateId: string;
  district: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  isSample: boolean;
}

interface AuditEntry {
  id: string;
  complaintId: string;
  previousStatus: string;
  status: string;
  actor: string;
  changedAt: string;
}

interface DashboardData {
  complaints: AdminComplaint[];
  matchedCount: number;
  limited: boolean;
  freshness: {
    bundledReferenceData: { states: number; parties: number; elections: number; lastUpdated: string };
    sampleData: { complaints: number; booths: number; scanLimited: boolean };
    latestComplaintUpdate: string | null;
  };
  auditLog: AuditEntry[];
}

interface Filters {
  status: string;
  category: string;
  state: string;
  q: string;
}

function updateQuery(filters: Filters) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState({}, '', url.toString());
}

function label(value: string) {
  return value.replaceAll('-', ' ');
}

export function AdminDashboard({ states }: { states: State[] }) {
  const [filters, setFilters] = useState<Filters>({ status: '', category: '', state: '', q: '' });
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [retry, setRetry] = useState(0);

  const params = useMemo(() => new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value) as Array<[string, string]>
  ).toString(), [filters]);

  useEffect(() => {
    updateQuery(filters);
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/complaints?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as DashboardData & { error?: string };
        if (!response.ok) throw new Error(body.error ?? 'The admin dashboard could not be loaded.');
        setData(body);
        setError('');
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setError(cause instanceof Error ? cause.message : 'The admin dashboard could not be loaded.');
        setData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [params, retry]);

  function updateFilter(key: keyof Filters, value: string) {
    setLoading(true);
    setError('');
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    setLoading(true);
    setError('');
    setFilters({ status: '', category: '', state: '', q: '' });
  }

  async function changeStatus(id: string, status: ComplaintStatus) {
    setUpdatingId(id);
    setError('');
    try {
      const response = await fetch(`/api/admin/complaints/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? 'Complaint status could not be changed.');
      setLoading(true);
      setRetry((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Complaint status could not be changed.');
    } finally {
      setUpdatingId('');
    }
  }

  const stateNames = useMemo(() => new Map(states.map((state) => [state.id, state.name])), [states]);

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div><Badge variant="warning">Admin console</Badge><h1>Complaint operations</h1><p>Manage complaint status and monitor the data actually available to this app.</p></div>
        <Link href="/" className={styles.secondaryLink}>Back to home</Link>
      </header>

      <section className={styles.filters} aria-label="Filter complaints">
        <label>Status<select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
          <option value="">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
        </select></label>
        <label>Category<select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)}>
          <option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{label(category)}</option>)}
        </select></label>
        <label>State or UT<select value={filters.state} onChange={(event) => updateFilter('state', event.target.value)}>
          <option value="">All states &amp; UTs</option>{states.map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
        </select></label>
        <label className={styles.search}>Search<input type="search" maxLength={100} value={filters.q} onChange={(event) => updateFilter('q', event.target.value)} placeholder="ID, district, or description" /></label>
        <Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button>
      </section>

      {error && <section className={styles.error} role="alert"><p>{error}</p><Button type="button" variant="outline" onClick={() => { setLoading(true); setRetry((value) => value + 1); }}>Try again</Button></section>}
      {loading && <div className={styles.loading} role="status">Loading complaint records…</div>}
      {!loading && data && (
        <>
          <section className={styles.metrics} aria-label="Data freshness and sample counts">
            <article><span>Visible complaints</span><strong>{data.matchedCount}{data.limited ? '+' : ''}</strong></article>
            <article><span>Sample complaints</span><strong>{data.freshness.sampleData.complaints}{data.freshness.sampleData.scanLimited ? '+' : ''}</strong></article>
            <article><span>Sample booths</span><strong>{data.freshness.sampleData.booths}{data.freshness.sampleData.scanLimited ? '+' : ''}</strong></article>
            <article><span>Latest complaint update</span><strong className={styles.metricDate}>{data.freshness.latestComplaintUpdate ? new Date(data.freshness.latestComplaintUpdate).toLocaleString() : 'No records'}</strong></article>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}><div><h2>Complaint queue</h2><p>{data.matchedCount} match{data.matchedCount === 1 ? '' : 'es'}{data.limited ? '; first 500 records scanned' : ''}</p></div></div>
            {data.complaints.length ? (
              <div className={styles.tableScroll} role="region" aria-label="Admin complaint queue" tabIndex={0}>
                <table>
                  <thead><tr><th>Complaint</th><th>Location</th><th>Category</th><th>Details</th><th>Submitted</th><th>Status</th></tr></thead>
                  <tbody>{data.complaints.map((complaint) => (
                    <tr key={complaint.id}>
                      <td><code>{complaint.id.slice(0, 12)}</code>{complaint.isSample && <Badge variant="sample" size="sm">Sample</Badge>}</td>
                      <td>{complaint.district}, {stateNames.get(complaint.stateId) ?? complaint.stateId}</td>
                      <td>{label(complaint.category)}</td>
                      <td className={styles.description}>{complaint.description}</td>
                      <td>{complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : 'Unknown'}</td>
                      <td><select aria-label={`Set status for complaint ${complaint.id}`} value={complaint.status} disabled={updatingId === complaint.id} onChange={(event) => changeStatus(complaint.id, event.target.value as ComplaintStatus)}>
                        {statuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
                      </select></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className={styles.empty}>No complaints match these filters.</p>}
          </section>

          <div className={styles.bottomGrid}>
            <section className={styles.panel}>
              <h2>Data freshness</h2>
              <p>{data.freshness.bundledReferenceData.lastUpdated}</p>
              <ul>
                <li>States and UTs: {data.freshness.bundledReferenceData.states}</li>
                <li>Parties: {data.freshness.bundledReferenceData.parties}</li>
                <li>Election reference records: {data.freshness.bundledReferenceData.elections}</li>
              </ul>
              <p>These are bundled reference files, not a live ECI feed.</p>
            </section>
            <section className={styles.panel}>
              <h2>Recent status audit</h2>
              {data.auditLog.length ? <ol className={styles.auditList}>
                {data.auditLog.slice(0, 12).map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.previousStatus} → {entry.status}</strong>
                    <span>Complaint {entry.complaintId.slice(0, 12)} · admin {entry.actor.slice(0, 8)}</span>
                    <time dateTime={entry.changedAt}>{new Date(entry.changedAt).toLocaleString()}</time>
                  </li>
                ))}
              </ol> : <p className={styles.empty}>No status changes have been recorded.</p>}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
