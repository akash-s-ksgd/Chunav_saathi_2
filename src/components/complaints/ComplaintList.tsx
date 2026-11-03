'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ComplaintCategory, ComplaintStatus, State } from '@/types';
import styles from './ComplaintList.module.css';

interface ComplaintListItem {
  id: string;
  category: ComplaintCategory;
  stateId: string;
  district: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  isSample: boolean;
}

interface ComplaintResponse {
  complaints: ComplaintListItem[];
  limited: boolean;
}

export function ComplaintList({ states }: { states: State[] }) {
  const [complaints, setComplaints] = useState<ComplaintListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [limited, setLimited] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/complaints')
      .then(async (response) => {
        const body = await response.json() as ComplaintResponse & { error?: string };
        if (!response.ok) throw new Error(body.error ?? 'Could not load your complaints.');
        if (active) {
          setComplaints(body.complaints);
          setLimited(body.limited);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load your complaints.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [retry]);

  const stateNames = new Map(states.map((state) => [state.id, state.name]));

  if (loading) return <div className={styles.skeleton} role="status">Loading your complaints…</div>;
  if (error) return <section className={styles.error} role="alert"><p>{error}</p><Button type="button" variant="outline" onClick={() => { setLoading(true); setRetry((value) => value + 1); }}>Try again</Button></section>;
  if (!complaints.length) return <EmptyState title="No complaints yet" description="If you want to report an election-related issue, you can file a complaint here." action={<Link className={styles.action} href="/complaints/new">File a complaint</Link>} />;

  return (
    <section className={styles.list} aria-label="Your complaint records">
      <p className={styles.count}>{complaints.length}{limited ? '+' : ''} complaint{complaints.length === 1 ? '' : 's'}</p>
      {complaints.map((complaint) => (
        <article className={styles.card} key={complaint.id}>
          <div className={styles.cardHeading}>
            <div><p className={styles.category}>{complaint.category.replaceAll('-', ' ')}</p><h2><Link href={`/complaints/${complaint.id}`}>{complaint.district}, {stateNames.get(complaint.stateId) ?? complaint.stateId}</Link></h2></div>
            <Badge variant={complaint.status === 'pending' ? 'warning' : complaint.status === 'resolved' ? 'success' : 'neutral'}>{complaint.status}</Badge>
          </div>
          <p className={styles.description}>{complaint.description}</p>
          <time dateTime={complaint.createdAt}>Submitted {new Date(complaint.createdAt).toLocaleDateString()}</time>
        </article>
      ))}
    </section>
  );
}
