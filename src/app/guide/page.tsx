import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Voter guide | ChunavSaathi',
  description: 'Practical voter-service guidance with links to official Election Commission of India portals.',
};

const guides = [
  {
    title: 'Check your name in the electoral roll',
    description: 'Search the official electoral roll before an election. If you have questions about your record, use the official voter service portal or call 1950.',
    links: [{ label: 'Electoral roll search', href: 'https://electoralsearch.eci.gov.in/' }, { label: "Voters' Service Portal", href: 'https://voters.eci.gov.in/' }],
  },
  {
    title: 'Apply for voter registration',
    description: 'Use Form 6 through the official portal to apply for inclusion in the electoral roll. Check the portal for current eligibility, required documents, and application status.',
    links: [{ label: 'Form 6 on the ECI portal', href: 'https://voters.eci.gov.in/form6' }],
  },
  {
    title: 'Verify election schedules and polling details',
    description: 'Expected election windows in ChunavSaathi are not ECI announcements. Confirm schedules and local instructions with the ECI or your state Chief Electoral Officer.',
    links: [{ label: 'Election Commission of India', href: 'https://www.eci.gov.in/' }, { label: 'Explore state reference pages', href: '/map' }],
  },
  {
    title: 'Find candidate affidavits',
    description: 'Review candidate disclosures using the official affidavit portal. This app does not score or endorse candidates.',
    links: [{ label: 'Candidate affidavits', href: 'https://affidavit.eci.gov.in/' }],
  },
  {
    title: 'Get help or report an issue',
    description: 'For official voter assistance, call the voter helpline at 1950 or use official ECI services. ChunavSaathi complaint submissions are an independent app feature and are not an official ECI filing.',
    links: [{ label: 'Voter Helpline app', href: 'https://play.google.com/store/apps/details?id=com.eci.citizen' }, { label: 'File a ChunavSaathi complaint', href: '/complaints/new' }],
  },
];

export default function GuidePage() {
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'Voter guide' }]} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>Official services first</p>
        <h1>Voter guide</h1>
        <p>These steps summarize the official service links curated for this project. Check the linked portals for the latest rules and requirements.</p>
      </header>
      <div className={styles.guideList}>
        {guides.map((guide, index) => (
          <article className={styles.guideCard} key={guide.title}>
            <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
            <div><h2>{guide.title}</h2><p>{guide.description}</p><div className={styles.links}>
              {guide.links.map((link) => link.href.startsWith('/')
                ? <a href={link.href} key={link.href}>{link.label}</a>
                : <a href={link.href} key={link.href} target="_blank" rel="noreferrer">{link.label} <ExternalLink size={14} /></a>)}
            </div></div>
          </article>
        ))}
      </div>
      <p className={styles.disclaimer}>ChunavSaathi is an independent project and is not affiliated with ECI. Verify current requirements with official sources.</p>
    </main>
  );
}
