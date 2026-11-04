import type { Metadata } from 'next';
import { MessageSquareText } from 'lucide-react';
import { ChatExperience } from '@/components/chat/ChatExperience';
import { states } from '@/lib/data';
import { parseVoterSegmentFilters } from '@/lib/voter-segments';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Ask AI | ChunavSaathi',
  description: 'Ask questions about voter services and ChunavSaathi election reference data.',
};

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const value = Array.isArray(params.state) ? params.state[0] : params.state;
  const initialStateId = value && states.some((state) => state.id === value) ? value : '';
  const segmentFilters = parseVoterSegmentFilters({
    get(key) {
      const value = params[key];
      return typeof value === 'string' ? value : null;
    },
  });

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <span className={styles.icon}><MessageSquareText size={22} aria-hidden="true" /></span>
        <div>
          <p>ChunavSaathi assistant</p>
          <h1>Ask about voter information</h1>
          <span>Neutral answers grounded in this app&apos;s reference data.</span>
        </div>
      </header>
      <ChatExperience
        states={states}
        initialStateId={initialStateId}
        segmentFilters={segmentFilters}
      />
    </main>
  );
}
