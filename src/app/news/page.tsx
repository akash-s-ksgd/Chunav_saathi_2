import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Headlines | ChunavSaathi',
  description: 'Check official election announcements and news-source availability.',
};

const sources = [
  { title: 'Election Commission of India', description: 'Official announcements, press notes and election updates.', href: 'https://www.eci.gov.in/' },
  { title: "ECI Voters' Service Portal", description: 'Voter services and election-related tools.', href: 'https://voters.eci.gov.in/' },
  { title: 'State Chief Electoral Officers', description: 'Use the state links in the map and state pages to find state-specific election information.', href: 'https://www.eci.gov.in/' },
];

export default function NewsPage() {
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'Headlines' }]} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>News and announcements</p>
        <h1>Headlines</h1>
        <p>ChunavSaathi has no verified news provider connected, so it does not invent or republish headlines.</p>
      </header>
      <section className={styles.unavailable} role="status">
        <h2>News feed unavailable</h2>
        <p>When a vetted provider is configured, headlines can appear here. For current election schedules and official announcements, use the Election Commission portals below.</p>
      </section>
      <section className={styles.sources}>
        <h2>Official information sources</h2>
        {sources.map((source) => (
          <a className={styles.sourceCard} href={source.href} target="_blank" rel="noreferrer" key={source.title}>
            <strong>{source.title}</strong><span>{source.description}</span><span className={styles.external}>Open source <ExternalLink size={14} /></span>
          </a>
        ))}
      </section>
      <p className={styles.disclaimer}>ChunavSaathi is an independent project and is not affiliated with ECI. Always verify important information at the source.</p>
    </main>
  );
}
