'use server';

import { ArrowRight, BookOpenCheck, MessageCircle, Newspaper, Search, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Hero } from '@/components/home/Hero';
import { HomeExplorer } from '@/components/home/HomeExplorer';
import { Marquee } from '@/components/ui/Marquee';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { states, elections, electors } from '@/lib/data';
const styles: Record<string, string> = {};

const actionLinks = [
  { title: 'Search the electoral roll', description: 'Find your voter registration using ECI.', href: 'https://electoralsearch.eci.gov.in/' },
  { title: 'Apply to register (Form 6)', description: 'Apply for inclusion in the electoral roll.', href: 'https://voters.eci.gov.in/form6' },
  { title: 'Candidate affidavits', description: 'Review candidate disclosures.', href: 'https://affidavit.eci.gov.in/' },
  { title: 'Voter Helpline app', description: 'Get official mobile app services.', href: 'https://play.google.com/store/apps/details?id=com.eci.citizen' },
];

const featureLinks = [
  { title: 'Election calendar', description: 'Filter expected election windows.', href: '/elections', icon: BookOpenCheck },
  { title: 'Headlines', description: 'Read recent election headlines.', href: '/news', icon: Newspaper },
  { title: 'Ask AI', description: 'Ask questions grounded in reference data.', href: '/chat', icon: MessageCircle },
  { title: 'Voter guide', description: 'Find practical steps for voter services.', href: '/guide', icon: ShieldCheck },
];

const mapViews = ['ruling-party', 'alliance', 'elections', 'voter-segments'] as const;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ view?: string | string[]; state?: string | string[] }> }) {
  const params = await searchParams;
  const viewParam = Array.isArray(params?.view) ? params.view[0] : params?.view;
  const stateParam = Array.isArray(params?.state) ? params.state[0] : params.state;
  const initialViewMode = mapViews.find((v) => v === viewParam) ?? 'ruling-party';
  const initialStateId = stateParam && states.some((s) => s.id === stateParam) ? stateParam : null;
  const totalElectors = Object.values(electors).reduce((sum, s) => sum + s.totalElectors, 0);

  return (
    <main className={`${styles.page} container stack`}>
      <Hero />
      <Marquee speed={35} className={styles.statesMarquee}>
        {states.map((s) => (
          <Link key={s.id} href={`/states/${s.id}`} className={styles.marqueeItem}>
            {s.name}
          </Link>
        ))}
      </Marquee>

      <section className={styles.statsSection} aria-label='Reference data coverage'>
        <div className={styles.statsGrid}>
          <div className={styles.statItem}><strong>{states.length}</strong><span>States &amp; UTs</span></div>
          <div className={styles.statItem}><strong>{elections.length}</strong><span>Election records</span></div>
          <div className={styles.statItem}><strong>{totalElectors.toLocaleString()}</strong><span>Total Electors (2024)</span></div>
        </div>
        <p className={styles.statsDisclaimer}>Bundled reference data; includes {elections.filter((e) => e.isDemo).length} Demo election. Not a live ECI feed.</p>
      </section>

      <HomeExplorer states={states} initialViewMode={initialViewMode} initialStateId={initialStateId} preferInitialViewMode={viewParam !== undefined} preferInitialStateId={stateParam !== undefined} />

      <section className={styles.actionHub} aria-labelledby='action-heading'>
        <SectionHeading title='ECI Action Hub' taglineHi='आधिकारिक सेवाएँ' taglineKn='ಅಧಿಕೃತ ಸೇವೆಗಳು' />
        <div className={styles.actionGrid}>
          {actionLinks.map((item) => (
            <a key={item.title} href={item.href} target='_blank' rel='noreferrer' className={styles.actionCard}>
              <span className={styles.actionIcon}><Search size={18} aria-hidden='true' /></span>
              <strong>{item.title}</strong>
              <span>{item.description}</span>
              <span className={styles.externalLabel}>Open official site <ArrowRight size={14} aria-hidden='true' /></span>
            </a>
          ))}
        </div>
      </section>

      <section className={styles.features} aria-labelledby='features-heading'>
        <SectionHeading title='Explore ChunavSaathi' taglineHi='एक जगह नागरिक जानकारी' taglineKn='ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ ನಾಗರಿಕ ಮಾಹಿತಿ' />
        <div className={styles.featureGrid}>
          {featureLinks.map(({ title, description, href, icon: Icon }) => (
            <Link href={href} key={href} className={styles.featureCard}>
              <Icon size={20} aria-hidden='true' />
              <strong>{title}</strong>
              <span>{description}</span>
              <span className={styles.cardLink}>Explore <ArrowRight size={14} aria-hidden='true' /></span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
