import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { NewsFeed } from '@/components/news/NewsFeed';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Latest election headlines | ChunavSaathi',
  description: 'Read recent election headlines from public news feeds and verify announcements with official sources.',
};

export default function NewsPage() {
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'Headlines' }]} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>News and announcements</p>
        <h1>Latest election headlines</h1>
        <p>Headlines are fetched from public news feeds and include only titles, source names, publication times, and links.</p>
      </header>
      <NewsFeed states={states} />
      <p className={styles.disclaimer}>ChunavSaathi is an independent project and is not affiliated with ECI. Always verify important information at the source.</p>
    </main>
  );
}
