'use client';

import { lazy, Suspense, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { states } from '@/lib/data';
import { parseVoterSegmentFilters } from '@/lib/voter-segments';
import styles from './ChatWidget.module.css';

const ChatExperience = lazy(async () => {
  const chatModule = await import('@/components/chat/ChatExperience');
  return { default: chatModule.ChatExperience };
});

export function ChatWidget({ initialStateId }: { initialStateId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const routeSegments = pathname.split('/').filter(Boolean);
  const routeStateId = pathname.startsWith('/states/') ? routeSegments[routeSegments.length - 1] : null;
  const mapStateId = pathname === '/map' ? searchParams.get('state') : null;
  const selectedStateId = routeStateId || mapStateId || initialStateId;
  const segmentFilters = parseVoterSegmentFilters(searchParams);

  if (pathname === '/chat') return null;

  return (
    <aside className={styles.widget} aria-label="Ask the ChunavSaathi assistant">
      {open && (
        <section className={styles.panel} aria-label="Assistant chat">
          <header className={styles.panelHeader}>
            <strong>Ask AI</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={19} /></button>
          </header>
          <Suspense fallback={(
            <div className={styles.loading} role="status" aria-label="Loading assistant">
              <span />
              <span />
              <span />
            </div>
          )}>
            <ChatExperience
              key={selectedStateId}
              states={states}
              initialStateId={selectedStateId}
              segmentFilters={segmentFilters}
              compact
            />
          </Suspense>
        </section>
      )}
      <button
        className={styles.toggle}
        type="button"
        aria-expanded={open}
        aria-label={open ? 'Close assistant' : 'Open assistant'}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        <span>{open ? 'Close' : 'Ask AI'}</span>
      </button>
    </aside>
  );
}
