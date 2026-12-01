import type { Metadata } from 'next';
import { AnalyticsDashboard, type AnalyticsFilters } from '@/components/analytics/AnalyticsDashboard';
import { states } from '@/lib/data';
import { parseVoterSegmentFilters } from '@/lib/voter-segments';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Analytics | ChunavSaathi',
  description: 'Explore your complaint activity and available election information.',
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const initialFilters: AnalyticsFilters = {
    status: single(params.status),
    category: single(params.category),
    state: single(params.state),
    from: single(params.from),
    to: single(params.to),
  };
  const initialSegmentFilters = parseVoterSegmentFilters({
    get(key) {
      return single(params[key]) || null;
    },
  });

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Your activity</p>
        <h1>Analytics</h1>
        <p>Explore clearly labelled synthetic segment examples and, when signed in, review your private complaint activity.</p>
      </header>
      <AnalyticsDashboard
        initialFilters={initialFilters}
        initialSegmentFilters={initialSegmentFilters}
        states={states}
      />
    </main>
  );
}
