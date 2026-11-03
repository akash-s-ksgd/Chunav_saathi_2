'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { State } from '@/types';
import styles from './BoothSearch.module.css';

interface BoothRecord {
  id: string;
  name: string;
  stateId: string;
  district: string;
  address: string;
  isAccessible: boolean;
  isSample: boolean;
}

export interface BoothFilters {
  q: string;
  state: string;
  accessible: string;
}

interface BoothResponse {
  booths: BoothRecord[];
  count: number;
  limited: boolean;
  sampleCount: number;
}

function updateQuery(filters: BoothFilters) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState({}, '', url.toString());
}

export function BoothSearch({ states, initialFilters }: { states: State[]; initialFilters: BoothFilters }) {
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState<BoothResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const queryString = useMemo(() => new URLSearchParams([
    ...Object.entries(filters).filter(([, value]) => value) as Array<[string, string]>,
    ['limit', '50'],
  ]).toString(), [filters]);

  useEffect(() => {
    updateQuery(filters);
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/booths?${queryString}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as BoothResponse & { error?: string };
        if (!response.ok) throw new Error(body.error ?? 'Booth search could not be completed.');
        setResult(body);
        setError('');
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setResult(null);
        setError(cause instanceof Error ? cause.message : 'Booth search could not be completed.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString, retry]);

  function updateFilter(key: keyof BoothFilters, value: string) {
    setLoading(true);
    setError('');
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    setLoading(true);
    setError('');
    setFilters({ q: '', state: '', accessible: '' });
  }

  const stateNames = useMemo(() => new Map(states.map((state) => [state.id, state.name])), [states]);

  return (
    <div className={styles.searchPage}>
      <section className={styles.filters} aria-label="Search polling booths">
        <label className={styles.searchField}>Search name, district, or address
          <span><Search size={16} aria-hidden="true" /><input value={filters.q} maxLength={100} onChange={(event) => updateFilter('q', event.target.value)} placeholder="Enter a search term" /></span>
        </label>
        <label>State or UT<select value={filters.state} onChange={(event) => updateFilter('state', event.target.value)}>
          <option value="">All states &amp; UTs</option>{states.map((state) => <option value={state.id} key={state.id}>{state.name}</option>)}
        </select></label>
        <label>Accessibility<select value={filters.accessible} onChange={(event) => updateFilter('accessible', event.target.value)}>
          <option value="">All locations</option><option value="true">Accessible flagged</option><option value="false">Not flagged</option>
        </select></label>
        <Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button>
      </section>
      {loading && <div className={styles.notice} role="status">Searching available booth records…</div>}
      {error && <section className={styles.notice} role="alert"><h2>Booth data unavailable</h2><p>{error}</p><p>No verified nationwide booth directory is bundled. Any records that are available are labelled as sample data.</p><Button type="button" variant="outline" onClick={() => { setLoading(true); setRetry((value) => value + 1); }}>Try again</Button></section>}
      {!loading && result && (
        <>
          <div className={styles.resultCount} aria-live="polite">
            <p>{result.count}{result.limited ? '+' : ''} booth record{result.count === 1 ? '' : 's'} shown</p>
            <p>{result.sampleCount} sample record{result.sampleCount === 1 ? '' : 's'}</p>
          </div>
          {result.booths.length ? <div className={styles.boothGrid}>
            {result.booths.map((booth) => (
              <article className={styles.boothCard} key={booth.id}>
                <div className={styles.cardHeader}><h2>{booth.name}</h2><div>{booth.isSample && <Badge variant="sample">Sample data</Badge>}{booth.isAccessible && <Badge variant="success">Accessibility flagged</Badge>}</div></div>
                <p>{booth.district}, {stateNames.get(booth.stateId) ?? booth.stateId}</p>
                <address>{booth.address}</address>
              </article>
            ))}
          </div> : <section className={styles.notice}><h2>No booth records found</h2><p>Try changing the filters. An empty result does not mean there is no polling station in your area; check the official electoral roll or your state CEO portal.</p></section>}
        </>
      )}
      <p className={styles.disclaimer}>Booth information may be incomplete or sample data. Confirm your polling location using official ECI services before travelling.</p>
    </div>
  );
}
