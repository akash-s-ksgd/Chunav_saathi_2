import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { BoothSearch, type BoothFilters } from '@/components/booths/BoothSearch';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Polling booths | ChunavSaathi',
  description: 'Search available polling-place records and see which are sample data.',
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function single(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : '';
}

export default async function BoothsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const initialFilters: BoothFilters = {
    q: single(params.q).slice(0, 100),
    state: states.some((state) => state.id === single(params.state)) ? single(params.state) : '',
    accessible: ['true', 'false'].includes(single(params.accessible)) ? single(params.accessible) : '',
  };
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'Polling booths' }]} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>Polling places</p>
        <h1>Booth search</h1>
        <p>Search available sample booth records. This is not a verified nationwide directory.</p>
      </header>
      <BoothSearch states={states} initialFilters={initialFilters} />
    </main>
  );
}
