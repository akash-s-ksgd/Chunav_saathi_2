import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'About and data sources | ChunavSaathi',
  description: 'Learn about ChunavSaathi, its reference data, privacy, and limitations.',
};

const sources = [
  { title: 'States and union territories', detail: 'Compiled from publicly available state assembly, capital, and Chief Minister references. These bundled records are not a live feed.', href: 'https://www.eci.gov.in/' },
  { title: 'Political parties', detail: 'Bundled reference list of parties and alliance tags for map visualization only; tags are not an endorsement or ranking.', href: 'https://www.eci.gov.in/' },
  { title: 'Election windows', detail: 'Historical and expected windows from bundled reference records. Unannounced dates are labelled as expected and must not be treated as an ECI schedule.', href: 'https://www.eci.gov.in/' },
  { title: 'State boundary GeoJSON', detail: 'Attributed in the project notes to adarshbiradar/maps-geojson. Those notes describe the licence as open source / public domain educational use (MIT-compatible); verify the current upstream licence before reuse.', href: 'https://github.com/adarshbiradar/maps-geojson' },
  { title: 'Election headlines', detail: 'Headlines are fetched from Google News RSS by default, or NewsAPI.org when a server-side NEWS_API_KEY is configured. ChunavSaathi stores and displays only headline title, source name, publication time, and link; it does not republish article text or rank parties. Provider terms apply. NewsAPI.org’s free Developer plan is for development/testing only; production use requires an eligible paid plan.', href: 'https://newsapi.org/terms' },
];

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'About' }]} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>Independent student project</p>
        <h1>About ChunavSaathi</h1>
        <p>ChunavSaathi is an independent civic-information project. It is not affiliated with the Election Commission of India or any government authority.</p>
      </header>

      <section className={styles.panel}>
        <h2>Data sources and limitations</h2>
        <div className={styles.sourceList}>
          {sources.map((source) => (
            <article key={source.title}>
              <h3>{source.title}</h3><p>{source.detail}</p>
              <a href={source.href} target="_blank" rel="noreferrer">Check official or source information <ExternalLink size={14} /></a>
            </article>
          ))}
        </div>
        <p className={styles.note}>Reference data is bundled with the app and has no automated freshness guarantee. Check official ECI or state CEO sources before acting on election information.</p>
      </section>

      <section className={styles.panel}>
        <h2>How election status is computed</h2>
        <p>Status is derived from each record&apos;s start and end dates: before the window is upcoming, within the inclusive window is ongoing, and after it is completed. This date calculation does not confirm that ECI has announced a schedule.</p>
      </section>

      <section className={styles.panel}>
        <h2>Privacy and stored information</h2>
        <p>If you create a verified account, the app may store your profile name, state, constituency, language preference, and optional EPIC number. EPIC is masked by default, can be revealed only in your profile, and can be changed or removed. We do not verify it against the official electoral roll or send it to the assistant, analytics, or exports. Messages containing an EPIC-like number are rejected before reaching the assistant.</p>
        <p>Complaint records include your chosen category, state, district, description, status, and timestamps. They are accessible to you and authorized administrators. Avoid putting unnecessary personal or sensitive details in a complaint.</p>
        <p>The profile page can delete your saved profile, EPIC, associated complaints, and Firebase sign-in account after you reauthenticate.</p>
        <p>News feeds contain only headline metadata and source links; provider terms apply. The optional NewsAPI.org integration requires a production-eligible plan for production use. Synthetic voter-segment, sample booth, and complaint records are labelled where shown.</p>
      </section>

      <section className={styles.panel}>
        <h2>Credits and official sources</h2>
        <p>Project implementation and reference data are maintained as an independent educational effort. Official voter services remain the authoritative source:</p>
        <ul>
          <li><a href="https://voters.eci.gov.in/" target="_blank" rel="noreferrer">ECI Voters&apos; Service Portal</a></li>
          <li><a href="https://electoralsearch.eci.gov.in/" target="_blank" rel="noreferrer">Electoral roll search</a></li>
          <li><a href="https://affidavit.eci.gov.in/" target="_blank" rel="noreferrer">Candidate affidavits</a></li>
          <li><a href="https://www.eci.gov.in/" target="_blank" rel="noreferrer">Election Commission of India</a></li>
          <li><a href="tel:1950">Voter helpline: 1950</a></li>
        </ul>
      </section>
    </main>
  );
}
