'use client';

import { ArrowRight, MessageCircle, Newspaper } from 'lucide-react';
import Link from 'next/link';
import MapSection from '@/components/map/MapSection';
import { NewsFeed } from '@/components/news/NewsFeed';
import { usePersistentState } from '@/lib/use-persistent-state';
import type { State } from '@/types';
import type { MapViewMode } from '@/components/map/map-utils';
import styles from '@/app/page.module.css';

const STATE_STORAGE_KEY = 'chunav_selected_state_v1';

function isStateId(value: unknown, states: Pick<State, 'id'>[]): value is string | null {
  return value === null || (typeof value === 'string' && states.some((state) => state.id === value));
}

export function HomeExplorer({
  states,
  initialViewMode,
  initialStateId,
  preferInitialViewMode,
  preferInitialStateId,
}: {
  states: State[];
  initialViewMode: MapViewMode;
  initialStateId: string | null;
  preferInitialViewMode: boolean;
  preferInitialStateId: boolean;
}) {
  // The home explorer owns selection so the map and state headlines stay in sync.
  const [selectedStateId, setSelectedStateId] = usePersistentState(
    STATE_STORAGE_KEY,
    initialStateId,
    (value): value is string | null => isStateId(value, states),
    !preferInitialStateId
  );

  return (
    <div className={styles.exploreGrid}>
      <section className={styles.mapSection} aria-labelledby="map-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>Explore</p>
            <h2 id="map-heading">India election map &amp; timeline</h2>
          </div>
          <Link href="/map">Map details <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <MapSection
          initialDate={new Date()}
          initialViewMode={initialViewMode}
          initialStateId={initialStateId}
          preferInitialViewMode={preferInitialViewMode}
          preferInitialStateId={preferInitialStateId}
          selectedStateId={selectedStateId}
          onSelectedStateChange={setSelectedStateId}
        />
      </section>

      <aside className={styles.homeSidebar} aria-label="Headlines and election assistant">
        <article className={styles.teaserCard}>
          <div className={styles.teaserTitle}><MessageCircle size={19} aria-hidden="true" /><h2>Ask about elections</h2></div>
          <p>Get help understanding the state and election reference data available in ChunavSaathi.</p>
          <Link href="/chat">Open the assistant <ArrowRight size={15} aria-hidden="true" /></Link>
        </article>
        <article className={styles.teaserCard}>
          <div className={styles.teaserTitle}><Newspaper size={19} aria-hidden="true" /><h2>Headlines</h2></div>
          <NewsFeed
            states={states}
            compact
            selectedStateId={selectedStateId}
            onSelectedStateChange={setSelectedStateId}
          />
          <Link href="/news">View all headlines <ArrowRight size={15} aria-hidden="true" /></Link>
        </article>
      </aside>
    </div>
  );
}
