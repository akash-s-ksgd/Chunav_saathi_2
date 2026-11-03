'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ComplaintForm } from '@/components/complaints/ComplaintForm';
import type { Complaint, State } from '@/types';
import styles from './ComplaintDetails.module.css';

export function ComplaintDetails({ id, states }: { id: string; states: State[] }) {
  const router = useRouter();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/complaints/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as { complaint?: Complaint; error?: string };
        if (!response.ok || !body.complaint) throw new Error(body.error ?? 'Complaint not found.');
        setComplaint(body.complaint);
        setError('');
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setError(cause instanceof Error ? cause.message : 'Complaint could not be loaded.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, retry]);

  async function deleteComplaint() {
    if (!window.confirm('Delete this pending complaint? This cannot be undone.')) return;
    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`/api/complaints/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!response.ok) {
        const body = await response.json() as { error?: string };
        throw new Error(body.error ?? 'Complaint could not be deleted.');
      }
      router.push('/complaints');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Complaint could not be deleted.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <div className={styles.loading} role="status">Loading complaint details…</div>;
  if (error && !complaint) {
    return <section className={styles.error} role="alert"><h1>Complaint unavailable</h1><p>{error}</p><Button type="button" variant="outline" onClick={() => { setLoading(true); setRetry((value) => value + 1); }}>Try again</Button></section>;
  }
  if (!complaint) return null;

  if (editing) {
    return (
      <section className={styles.detail}>
        <div className={styles.actions}><Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel editing</Button></div>
        <ComplaintForm
          states={states}
          complaintId={id}
          initialComplaint={complaint}
          onSaved={(updated) => { setComplaint(updated); setEditing(false); }}
        />
      </section>
    );
  }

  return (
    <article className={styles.detail}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>Complaint record</p><h1>{complaint.district}, {states.find((state) => state.id === complaint.stateId)?.name ?? complaint.stateId}</h1></div>
        <Badge variant={complaint.status === 'pending' ? 'warning' : complaint.status === 'resolved' ? 'success' : 'neutral'}>{complaint.status}</Badge>
      </header>
      {error && <p className={styles.inlineError} role="alert">{error}</p>}
      <dl className={styles.facts}>
        <div><dt>Category</dt><dd>{complaint.category.replaceAll('-', ' ')}</dd></div>
        <div><dt>Submitted</dt><dd><time dateTime={complaint.createdAt}>{new Date(complaint.createdAt).toLocaleString()}</time></dd></div>
        <div><dt>Last updated</dt><dd><time dateTime={complaint.updatedAt}>{new Date(complaint.updatedAt).toLocaleString()}</time></dd></div>
      </dl>
      <section className={styles.description}><h2>Description</h2><p>{complaint.description}</p></section>
      {complaint.status === 'pending' ? (
        <div className={styles.actions}>
          <Button type="button" variant="outline" onClick={() => setEditing(true)}>Edit complaint</Button>
          <Button type="button" variant="danger" isLoading={deleting} onClick={deleteComplaint}>Delete complaint</Button>
        </div>
      ) : <p className={styles.readOnly}>This complaint is no longer pending, so it cannot be edited or deleted.</p>}
    </article>
  );
}
