'use client';

import { useMemo, useReducer } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock3, ExternalLink, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { daysUntil } from '@/lib/data';
import type { ElectionWithStatus, State } from '@/types';
import styles from './ElectionList.module.css';

export interface ElectionFilters {
  status: string;
  year: string;
  state: string;
  query: string;
}

type ElectionFilterAction =
  | { type: 'replace'; filters: ElectionFilters }
  | { type: 'clear' };

function electionFilterReducer(state: ElectionFilters, action: ElectionFilterAction): ElectionFilters {
  if (action.type === 'clear') return { status: '', year: '', state: '', query: '' };
  return action.filters;
}

interface ElectionListProps {
  elections: ElectionWithStatus[];
  states: State[];
  now: Date;
  initialFilters: ElectionFilters;
}

function updateQuery(filters: ElectionFilters) {
  const url = new URL(window.location.href);
  const values: Array<[string, string]> = [
    ['status', filters.status],
    ['year', filters.year],
    ['state', filters.state],
    ['q', filters.query],
  ];
  for (const [key, value] of values) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState({}, '', url.toString());
}

function FilterBar({
  filters,
  years,
  states,
  onChange,
  onClear,
}: {
  filters: ElectionFilters;
  years: number[];
  states: State[];
  onChange: (filters: ElectionFilters) => void;
  onClear: () => void;
}) {
  return (
    <div className={styles.filters} aria-label="Filter elections">
      <label>
        Status
        <select value={filters.status} onChange={(event) => onChange({ ...filters, status: event.target.value })}>
          <option value="">All statuses</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
        </select>
      </label>
      <label>
        Year
        <select value={filters.year} onChange={(event) => onChange({ ...filters, year: event.target.value })}>
          <option value="">All years</option>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
      </label>
      <label>
        State or UT
        <select value={filters.state} onChange={(event) => onChange({ ...filters, state: event.target.value })}>
          <option value="">All states &amp; UTs</option>
          {states.map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
        </select>
      </label>
      <label className={styles.searchField}>
        Search
        <span className={styles.searchInputWrap}>
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={filters.query}
            onChange={(event) => onChange({ ...filters, query: event.target.value })}
            placeholder="State, code, or election type"
          />
        </span>
      </label>
      <Button type="button" variant="outline" onClick={onClear}>Clear filters</Button>
    </div>
  );
}

function ElectionCard({ election, state, now }: { election: ElectionWithStatus; state?: State; now: Date }) {
  const name = state?.name ?? election.stateId;
  return (
    <article className={styles.electionCard}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.cardKicker}>{election.type === 'assembly' ? 'Legislative Assembly' : 'General election'}</p>
          <h2><Link href={`/states/${election.stateId}`}>{name}</Link></h2>
        </div>
        <div className={styles.badges}>
          <Badge variant={election.status === 'upcoming' ? 'info' : election.status === 'ongoing' ? 'warning' : 'neutral'}>
            {election.status}
          </Badge>
          {election.isDemo && <Badge variant="demo">Demo</Badge>}
          {election.verifyNote && <Badge variant="unverified">Unverified</Badge>}
        </div>
      </div>
      <div className={styles.window}>
        <CalendarDays size={16} aria-hidden="true" />
        <span>{election.windowStart} – {election.windowEnd}</span>
        <strong>{election.year}</strong>
      </div>
      {election.status === 'upcoming' && (
        <p className={styles.countdown}><Clock3 size={15} aria-hidden="true" /> Starts in {daysUntil(election.windowStart, now)} days</p>
      )}
      {!election.officialScheduleAnnounced && (
        <p className={styles.disclaimer}>Expected window, not announced by ECI.</p>
      )}
      {election.verifyNote && <p className={styles.note}>{election.verifyNote}</p>}
      <a className={styles.eciLink} href="https://www.eci.gov.in/" target="_blank" rel="noreferrer">
        Verify with ECI <ExternalLink size={14} aria-hidden="true" />
      </a>
    </article>
  );
}

export function ElectionList({
  elections,
  states,
  now,
  initialFilters,
}: ElectionListProps) {
  // Election filters change together and are mirrored to the URL as one shareable selection.
  const [filters, dispatchFilters] = useReducer(electionFilterReducer, initialFilters);
  const years = useMemo(() => [...new Set(elections.map((election) => election.year))].sort((a, b) => a - b), [elections]);
  // Keep the lookup and filtered rows derived rather than maintaining duplicate state.
  const stateMap = useMemo(() => new Map(states.map((state) => [state.id, state])), [states]);

  const filtered = useMemo(() => elections.filter((election) => {
    const state = stateMap.get(election.stateId);
    const searchText = `${state?.name ?? ''} ${election.stateId} ${election.type} ${election.year}`.toLowerCase();
    return (!filters.status || election.status === filters.status)
      && (!filters.year || election.year === Number(filters.year))
      && (!filters.state || election.stateId === filters.state)
      && (!filters.query || searchText.includes(filters.query.trim().toLowerCase()));
  }), [elections, filters, stateMap]);

  function changeFilters(next: ElectionFilters) {
    dispatchFilters({ type: 'replace', filters: next });
    updateQuery(next);
  }

  function clearFilters() {
    dispatchFilters({ type: 'clear' });
    updateQuery({ status: '', year: '', state: '', query: '' });
  }

  return (
    <div className={styles.list}>
      <FilterBar filters={filters} years={years} states={states} onChange={changeFilters} onClear={clearFilters} />
      <div className={styles.listHeader} aria-live="polite">
        <h2>Election records</h2>
        <span>{filtered.length} of {elections.length} records</span>
      </div>
      <div className={styles.scrollRegion} role="region" aria-label="Filtered election records" tabIndex={0}>
        {filtered.length ? (
          filtered.map((election) => (
            <ElectionCard
              key={election.id}
              election={election}
              state={stateMap.get(election.stateId)}
              now={now}
            />
          ))
        ) : (
          <EmptyState
            title="No elections match these filters"
            description="Try changing the status, year, state, or search terms."
            action={<Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button>}
          />
        )}
      </div>
    </div>
  );
}
