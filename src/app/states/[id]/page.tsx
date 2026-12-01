import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CalendarDays, MapPin, MessageCircle, Vote } from 'lucide-react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { NewsFeed } from '@/components/news/NewsFeed';
import { Badge } from '@/components/ui/Badge';
import { getElectionsForState, getParty, getState, states } from '@/lib/data';
const styles: Record<string, string> = {};

export function generateStaticParams() {
  return states.map((state) => ({ id: state.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const state = getState(id.toUpperCase());
  if (!state) return { title: 'State not found | ChunavSaathi' };
  return {
    title: `${state.name} elections | ChunavSaathi`,
    description: `Election reference information and official links for ${state.name}.`,
  };
}

export default async function StatePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const state = getState(id.toUpperCase());
  if (!state) notFound();

  const party = state.rulingParty ? getParty(state.rulingParty) : undefined;
  const elections = getElectionsForState(state.id, new Date());
  const upcoming = elections.find((election) => election.status === 'upcoming');
  const nextElection = upcoming ?? [...elections].reverse()[0];

  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'Map', href: '/map' }, { label: state.name }]} />

      <header className={styles.stateHeader}>
        <div>
          <p className={styles.kicker}>{state.type === 'state' ? 'State' : 'Union territory'} · {state.id}</p>
          <h1>{state.name}</h1>
          <p className={styles.location}><MapPin size={16} aria-hidden="true" /> Capital: {state.capital}</p>
        </div>
        <div className={styles.politics}>
          <span className={styles.partyChip} style={{ borderColor: party?.color ?? '#9ca3af' }}>
            Ruling party: <strong>{party?.abbreviation ?? 'Not recorded'}</strong>
          </span>
          <span className={styles.allianceChip}>Alliance: <strong>{state.alliance ?? 'Not recorded'}</strong></span>
        </div>
      </header>

      <section className={styles.facts} aria-label="State facts">
        <article><span>Assembly seats</span><strong>{state.assemblySeats || 'Not recorded'}</strong></article>
        <article><span>Last election year</span><strong>{state.lastElectionYear ?? 'Not recorded'}</strong></article>
        <article><span>Next due year</span><strong>{state.nextDueYear ?? 'Not recorded'}</strong></article>
        <article><span>Election records</span><strong>{elections.length}</strong></article>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <div><p className={styles.kicker}>Schedule</p><h2>Election history &amp; next window</h2></div>
          <Link href="/elections">All elections <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        {nextElection && (
          <aside className={styles.nextElection}>
            <div className={styles.nextTitle}>
              <CalendarDays size={18} aria-hidden="true" />
              <strong>{nextElection.year} {nextElection.type === 'assembly' ? 'assembly' : 'general'} election</strong>
              <Badge variant={nextElection.isDemo ? 'demo' : nextElection.officialScheduleAnnounced ? 'success' : 'warning'}>
                {nextElection.isDemo ? 'Demo data' : nextElection.officialScheduleAnnounced ? nextElection.status : 'Expected window'}
              </Badge>
            </div>
            <p>{nextElection.windowStart} to {nextElection.windowEnd}</p>
            {!nextElection.officialScheduleAnnounced && <p className={styles.notice}>Expected window; not announced by ECI.</p>}
            {nextElection.verifyNote && <p className={styles.notice}>{nextElection.verifyNote}</p>}
          </aside>
        )}
        {elections.length ? (
          <ol className={styles.electionList}>
            {elections.map((election) => (
              <li key={election.id}>
                <span className={styles.electionYear}>{election.year}</span>
                <span>{election.type === 'assembly' ? 'Legislative Assembly' : 'General election'}</span>
                <span>{election.windowStart} – {election.windowEnd}</span>
                <Badge variant={election.isDemo ? 'demo' : 'neutral'}>
                  {election.isDemo ? 'Demo' : election.status}
                </Badge>
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.empty}>No election records are available for this state.</p>
        )}
      </section>

      <div className={styles.secondaryGrid}>
        <section className={styles.dataCard}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.kicker}>Aggregate context</p><h2>Voter segments</h2></div>
          </div>
          <p className={styles.empty}>No vetted aggregate age, income, language, or urban/rural segment dataset is available. No values are estimated.</p>
        </section>

        <section className={styles.dataCard}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.kicker}>Local information</p><h2>Polling booths &amp; headlines</h2></div>
          </div>
          <p className={styles.empty}>Verified booth counts are not connected. Headlines come from public feeds and are not endorsed by ChunavSaathi.</p>
          <NewsFeed states={states} initialStateId={state.id} compact />
          <div className={styles.inlineLinks}>
            <Link href="/booths">Booth information <ArrowRight size={14} aria-hidden="true" /></Link>
            <Link href="/news">News sources <ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
        </section>
      </div>

      <section className={styles.askCard}>
        <div>
          <p className={styles.kicker}>Have a question?</p>
          <h2>Ask AI about {state.name}</h2>
          <p>Questions should be checked against the linked official sources.</p>
        </div>
        <Link href={`/chat?state=${encodeURIComponent(state.id)}`} className={styles.askLink}>
          <MessageCircle size={17} aria-hidden="true" /> Ask about this state <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </section>

      <section className={styles.official}>
        <Vote size={18} aria-hidden="true" />
        <p>Verify election announcements and voter-service details with the official Election Commission or State CEO.</p>
        <a href={state.eciUrl} target="_blank" rel="noreferrer">Open official state CEO portal ↗</a>
      </section>
    </main>
  );
}
