import type { Metadata } from 'next';
import { connection } from 'next/server';
import Link from 'next/link';
import { ArrowRight, BookOpenCheck, MessageCircle, Newspaper, Search, ShieldCheck } from 'lucide-react';
import MapSection from '@/components/map/MapSection';
import { NewsFeed } from '@/components/news/NewsFeed';
import { states, parties, elections } from '@/lib/data';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'ChunavSaathi | Know your vote. Track the facts.',
  description: 'Explore Indian election reference data, state maps, voter resources and civic information. Independent and not affiliated with ECI.',
};

const actionLinks = [
  {
    title: 'Search the electoral roll',
    description: 'Find your voter registration using the official ECI service.',
    href: 'https://electoralsearch.eci.gov.in/',
    external: true,
  },
  {
    title: 'Apply to register (Form 6)',
    description: 'Use the official portal to apply for inclusion in the electoral roll.',
    href: 'https://voters.eci.gov.in/form6',
    external: true,
  },
  {
    title: 'Candidate affidavits',
    description: 'Review candidate disclosures published through the ECI portal.',
    href: 'https://affidavit.eci.gov.in/',
    external: true,
  },
  {
    title: 'Voter Helpline app',
    description: 'Get voter services from the official mobile app.',
    href: 'https://play.google.com/store/apps/details?id=com.eci.citizen',
    external: true,
  },
];

const featureLinks = [
  { title: 'Election calendar', description: 'Filter expected election windows by state, year, and status.', href: '/elections', icon: BookOpenCheck },
  { title: 'Headlines', description: 'Read recent election headlines from public news feeds.', href: '/news', icon: Newspaper },
  { title: 'Ask AI', description: 'Ask a question grounded in the platform’s reference data.', href: '/chat', icon: MessageCircle },
  { title: 'Voter guide', description: 'Find practical steps and official links for voter services.', href: '/guide', icon: ShieldCheck },
];

const mapViews = ['ruling-party', 'alliance', 'elections', 'voter-segments'] as const;

export default async function HomePage({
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
      <section className={styles.intro}>
        <div>
          <p className={styles.kicker}>Independent civic information</p>
          <h1>Know your vote. Track the facts.</h1>
          <p className={styles.introText}>
            Explore state-level election reference data and verify important details directly with official sources.
          </p>
        </div>
        <Link className={styles.primaryLink} href="/map">
          Open full map <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section className={styles.stats} aria-label="Reference data coverage">
        <div><strong>{states.length}</strong><span>States &amp; UTs</span></div>
        <div><strong>{elections.length}</strong><span>Election records</span></div>
        <div><strong>{parties.length}</strong><span>Political parties</span></div>
        <p>Bundled reference data; includes {elections.filter((election) => election.isDemo).length} Demo election. Not a live ECI feed.</p>
      </section>

      <div className={styles.exploreGrid}>
        <section className={styles.mapSection} aria-labelledby="map-heading">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.kicker}>Explore</p>
              <h2 id="map-heading">India election map &amp; timeline</h2>
            </div>
            <Link href="/map">Map details <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <MapSection initialDate={new Date()} initialViewMode={initialViewMode} initialStateId={initialStateId} />
        </section>

        <aside className={styles.homeSidebar} aria-label="Headlines and election assistant">
          <article className={styles.teaserCard}>
            <div className={styles.teaserTitle}><MessageCircle size={19} aria-hidden="true" /><h2>Ask about elections</h2></div>
            <p>Get help understanding the state and election reference data available in ChunavSaathi.</p>
            <Link href="/chat">Open the assistant <ArrowRight size={15} aria-hidden="true" /></Link>
          </article>
          <article className={styles.teaserCard}>
            <div className={styles.teaserTitle}><Newspaper size={19} aria-hidden="true" /><h2>Headlines</h2></div>
            <NewsFeed states={states} compact />
            <Link href="/news">View all headlines <ArrowRight size={15} aria-hidden="true" /></Link>
          </article>
        </aside>
      </div>

      <section className={styles.actionHub} aria-labelledby="action-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>Official services</p>
            <h2 id="action-heading">ECI Action Hub</h2>
          </div>
          <p>These links leave ChunavSaathi and open official voter services.</p>
        </div>
        <div className={styles.actionGrid}>
          {actionLinks.map((item) => (
            <a key={item.title} href={item.href} target="_blank" rel="noreferrer" className={styles.actionCard}>
              <span className={styles.actionIcon}><Search size={18} aria-hidden="true" /></span>
              <strong>{item.title}</strong>
              <span>{item.description}</span>
              <span className={styles.externalLabel}>Open official site ↗</span>
            </a>
          ))}
        </div>
      </section>

      <section className={styles.features} aria-labelledby="features-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>Explore ChunavSaathi</p>
            <h2 id="features-heading">Civic information in one place</h2>
          </div>
        </div>
        <div className={styles.featureGrid}>
          {featureLinks.map(({ title, description, href, icon: Icon }) => (
            <Link href={href} key={href} className={styles.featureCard}>
              <Icon size={20} aria-hidden="true" />
              <strong>{title}</strong>
              <span>{description}</span>
              <span className={styles.cardLink}>Explore <ArrowRight size={14} aria-hidden="true" /></span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
