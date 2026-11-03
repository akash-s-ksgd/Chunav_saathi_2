import type { Metadata } from 'next';
import { connection } from 'next/server';
import MapSection from '@/components/map/MapSection';
import type { MapViewMode } from '@/components/map/map-utils';
import { states } from '@/lib/data';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'India election map | ChunavSaathi',
  description: 'Explore state-level election reference data with an interactive India map.',
};

const mapViews: MapViewMode[] = ['ruling-party', 'alliance', 'elections', 'voter-segments'];

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; state?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const viewParam = Array.isArray(params.view) ? params.view[0] : params.view;
  const stateParam = Array.isArray(params.state) ? params.state[0] : params.state;
  const initialViewMode = mapViews.find((view) => view === viewParam) ?? 'ruling-party';
  const initialStateId = stateParam && states.some((state) => state.id === stateParam) ? stateParam : null;

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <p>Explore India</p>
        <h1>Election map</h1>
        <span>Reference data only; party colors identify affiliations and do not imply endorsement.</span>
      </header>
      <MapSection
        initialDate={new Date()}
        initialViewMode={initialViewMode}
        initialStateId={initialStateId}
      />
    </main>
  );
}
