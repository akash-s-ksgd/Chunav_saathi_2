'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { ComplaintCategory, State } from '@/types';
import styles from './ComplaintForm.module.css';

const categories: Array<{ value: ComplaintCategory; label: string }> = [
  { value: 'booth-issue', label: 'Polling place issue' },
  { value: 'voter-id', label: 'Voter ID or electoral roll' },
  { value: 'intimidation', label: 'Intimidation or coercion' },
  { value: 'misinformation', label: 'Election misinformation' },
  { value: 'accessibility', label: 'Accessibility' },
  { value: 'other', label: 'Other' },
];

export function ComplaintForm({ states }: { states: State[] }) {
  const router = useRouter();
  const idempotencyKey = useRef(crypto.randomUUID());
  const [category, setCategory] = useState<ComplaintCategory>('other');
  const [stateId, setStateId] = useState('');
  const [district, setDistrict] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, stateId, district, description, idempotencyKey: idempotencyKey.current }),
      });
      const body = await response.json() as { complaint?: { id: string }; error?: string };
      if (!response.ok || !body.complaint?.id) {
        throw new Error(body.error ?? 'Your complaint could not be submitted. Please try again.');
      }
      router.push(`/complaints/${encodeURIComponent(body.complaint.id)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your complaint could not be submitted. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.field}>Category
        <select required value={category} onChange={(event) => setCategory(event.target.value as ComplaintCategory)}>
          {categories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label className={styles.field}>State or union territory
        <select required value={stateId} onChange={(event) => setStateId(event.target.value)}>
          <option value="">Select a state or UT</option>
          {states.map((state) => <option value={state.id} key={state.id}>{state.name}</option>)}
        </select>
      </label>
      <label className={styles.field}>District
        <input required value={district} maxLength={100} onChange={(event) => setDistrict(event.target.value)} placeholder="Enter district" />
      </label>
      <label className={styles.field}>What happened?
        <textarea required minLength={10} maxLength={5000} rows={7} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the issue without including unnecessary personal information." />
        <span className={styles.hint}>{description.length}/5000 characters (minimum 10)</span>
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Button type="submit" size="lg" isLoading={saving} disabled={!stateId || !district.trim() || description.trim().length < 10}>Submit complaint</Button>
      <p className={styles.note}>Submissions are visible to you and authorized administrators. A complaint is not an official ECI filing.</p>
    </form>
  );
}
