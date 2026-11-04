'use client';

import useSWR from 'swr';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, RotateCw } from 'lucide-react';
import type { State } from '@/types';
import type { NewsItem } from '@/lib/news-feed';
import styles from './NewsFeed.module.css';

interface NewsResponse {
  items: NewsItem[];
  fetchedAt: string;
  stale: boolean;
  provider: string;
}

interface NewsFeedProps {
  states: Pick<State, 'id' | 'name'>[];
  initialStateId?: string | null;
  selectedStateId?: string | null;
  onSelectedStateChange?: (stateId: string | null) => void;
  compact?: boolean;
}

async function fetchNews(url: string): Promise<NewsResponse> {
  const response = await fetch(url);
  const body: unknown = await response.json();
  if (!response.ok) {
    const error = body && typeof body === 'object' && 'error' in body
      && typeof body.error === 'string'
      ? body.error
      : 'Headlines are temporarily unavailable. Please try again.';
    throw new Error(error);
  }
  if (!body || typeof body !== 'object' || !Array.isArray((body as NewsResponse).items)) {
    throw new Error('The headlines response could not be read. Please try again.');
  }
  return body as NewsResponse;
}

function relativeTime(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return 'Time unavailable';
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (Math.abs(seconds) < 60) return formatter.format(seconds, 'second');
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, 'hour');
  return formatter.format(Math.round(hours / 24), 'day');
}

export function NewsFeed({
  states,
  initialStateId = null,
  selectedStateId: controlledSelectedStateId,
  onSelectedStateChange,
  compact = false,
}: NewsFeedProps) {
  const [localStateId, setLocalStateId] = useState(initialStateId ?? '');
  const stateId = controlledSelectedStateId === undefined
    ? localStateId
    : controlledSelectedStateId ?? '';
  const [scopeChoice, setScopeChoice] = useState<{ stateId: string; scope: 'india' | 'state' } | null>(null);
  const scope = scopeChoice?.stateId === stateId
    ? scopeChoice.scope
    : stateId ? 'state' : 'india';
  const [expanded, setExpanded] = useState(compact);
  const [hasBeenVisible, setHasBeenVisible] = useState(!compact);
  const rootRef = useRef<HTMLElement | null>(null);
  const setRootElement = useCallback((element: HTMLElement | null) => {
    rootRef.current = element;
  }, []);
  const requestUrl = scope === 'state' && stateId
    ? `/api/news?state=${encodeURIComponent(stateId)}`
    : scope === 'india'
      ? '/api/news'
      : null;
  useEffect(() => {
    if (!compact || hasBeenVisible || !rootRef.current) return;
    // Compact feeds on long pages wait until near view to avoid background RSS requests.
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHasBeenVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '160px' });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [compact, hasBeenVisible]);

  const isWaitingForVisibility = compact && !hasBeenVisible && typeof IntersectionObserver !== 'undefined';
  const shouldFetch = !compact || hasBeenVisible || typeof IntersectionObserver === 'undefined';
  const { data, error, isLoading, mutate } = useSWR<NewsResponse, Error>(
    shouldFetch ? requestUrl : null,
    fetchNews,
    {
      revalidateOnFocus: true,
      keepPreviousData: false,
    }
  );
  const selectedState = states.find((state) => state.id === stateId);

  function changeState(nextStateId: string) {
    if (controlledSelectedStateId === undefined) setLocalStateId(nextStateId);
    onSelectedStateChange?.(nextStateId || null);
  }

  const content = (
    <>
      <div className={styles.controls}>
        <div className={styles.tabs} role="group" aria-label="Headline region">
          <button
            type="button"
            aria-pressed={scope === 'india'}
            onClick={() => setScopeChoice({ stateId, scope: 'india' })}
          >
            All India
          </button>
          <button
            type="button"
            aria-pressed={scope === 'state'}
            onClick={() => setScopeChoice({ stateId, scope: 'state' })}
            disabled={!stateId}
          >
            Selected state
          </button>
        </div>
        <label className={styles.stateSelect}>
          <span>State or Union Territory</span>
          <select
            value={stateId}
            onChange={(event) => changeState(event.target.value)}
          >
            <option value="">Choose a state</option>
            {states.map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
          </select>
        </label>
      </div>

      {scope === 'state' && !stateId ? (
        <p className={styles.message}>Choose a state to see state-specific headlines.</p>
      ) : isLoading || isWaitingForVisibility ? (
        <div className={styles.skeletonList} role="status" aria-label="Loading headlines">
          {Array.from({ length: 3 }, (_, index) => <div className={styles.skeleton} key={index} />)}
        </div>
      ) : error ? (
        <div className={styles.message} role="alert">
          <p>{error.message}</p>
          <button type="button" className={styles.retry} onClick={() => void mutate()}>
            <RotateCw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : !data?.items.length ? (
        <p className={styles.message}>No headlines are available right now. Please try again later.</p>
      ) : (
        <>
          {data.stale && <p className={styles.staleNotice}>Showing previously cached headlines; refresh failed.</p>}
          <ul className={styles.items}>
            {data.items.slice(0, compact ? 3 : data.items.length).map((item) => (
              <li key={`${item.link}-${item.publishedAt}`}>
                <a href={item.link} target="_blank" rel="noopener noreferrer">
                  <span>{item.title}</span><ExternalLink size={15} aria-hidden="true" />
                </a>
                <p><strong>{item.sourceName}</strong><time dateTime={item.publishedAt}>{relativeTime(item.publishedAt)}</time></p>
              </li>
            ))}
          </ul>
          <p className={styles.feedMeta}>
            {selectedState && scope === 'state' ? `Headlines for ${selectedState.name}` : 'All India headlines'}
            {compact && data.items.length > 3 && ` · Showing 3 of ${data.items.length}`}
            {data.fetchedAt && ` · Updated ${relativeTime(data.fetchedAt)}`}
          </p>
        </>
      )}
      <p className={styles.disclaimer}>
        Headlines from public news feeds; not endorsed by ChunavSaathi.
      </p>
    </>
  );

  if (compact) {
    return (
      <details ref={setRootElement} className={styles.compact} open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)}>
        <summary>Latest election headlines</summary>
        <div className={styles.compactContent}>{content}</div>
      </details>
    );
  }

  return <section ref={setRootElement} className={styles.feed} aria-label="Latest election headlines">{content}</section>;
}
