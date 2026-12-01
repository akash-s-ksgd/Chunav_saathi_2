'use client';

import { ArrowRight, MessageCircle, Newspaper } from 'lucide-react';
import Link from 'next/link';
import MapSection from '@/components/map/MapSection';
import { NewsFeed } from '@/components/news/NewsFeed';
import { usePersistentState } from '@/lib/use-persistent-state';
import type { State } from '@/types';
import type { MapViewMode } from '@/components/map/map-utils';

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
  preferInitialStateId: boolean;
  preferInitialViewMode: boolean;
}) {
  const [selectedStateId, setSelectedStateId] = usePersistentState(
    STATE_STORAGE_KEY,
    initialStateId,
    (value): value is string | null => isStateId(value, states),
    !preferInitialStateId
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-8">
      <section className="lg:col-span-2 bg-[var(--color-surface)] border-2 border-[var(--color-ink)] rounded-2xl p-6 shadow-sm" aria-labelledby="map-heading">
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-[var(--color-accent)] text-xs font-bold uppercase tracking-wider mb-1">Explore</p>
            <h2 id="map-heading" className="font-display text-2xl font-bold text-[var(--color-ink)]">India election map &amp; timeline</h2>
          </div>
          <Link href="/map" className="inline-flex items-center gap-1 text-[var(--color-accent)] font-semibold text-sm hover:opacity-80">
            Map details <ArrowRight size={15} aria-hidden="true" />
          </Link>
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

      <aside className="flex flex-col gap-8" aria-label="Headlines and election assistant">
        <article className="bg-[var(--color-paper)] border-2 border-[var(--color-ink)] rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle size={19} aria-hidden="true" className="text-[var(--color-accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Ask about elections</h2>
          </div>
          <p className="text-sm text-[var(--color-ink-2)]">Get help understanding the state and election reference data available in ChunavSaathi.</p>
          <Link href="/chat" className="inline-flex items-center gap-1 text-[var(--color-accent)] font-semibold text-sm hover:opacity-80 mt-4">
            Open the assistant <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </article>
        <article className="bg-[var(--color-paper)] border-2 border-[var(--color-ink)] rounded-2xl p-6 shadow-sm flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Newspaper size={19} aria-hidden="true" className="text-[var(--color-accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">Headlines</h2>
          </div>
          <NewsFeed
            states={states}
            compact
            selectedStateId={selectedStateId}
            onSelectedStateChange={setSelectedStateId}
            className="flex-1"
          />
          <Link href="/news" className="inline-flex items-center gap-1 text-[var(--color-accent)] font-semibold text-sm hover:opacity-80 mt-4">
            View all headlines <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </article>
      </aside>
    </div>
  );
}
