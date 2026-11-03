'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { Complaint, ComplaintCategory, State } from '@/types';
import styles from './ComplaintForm.module.css';

const categories: Array<{ value: ComplaintCategory; label: string }> = [
  { value: 'booth-issue', label: 'Polling place issue' },
  { value: 'voter-id', label: 'Voter ID or electoral roll' },
  { value: 'intimidation', label: 'Intimidation or coercion' },
  { value: 'misinformation', label: 'Election misinformation' },
  { value: 'accessibility', label: 'Accessibility' },
  { value: 'other', label: 'Other' },
];

interface ComplaintFormProps {
  states: State[];
  complaintId?: string;
  initialComplaint?: Pick<Complaint, 'category' | 'stateId' | 'district' | 'description'>;
  onSaved?: (complaint: Complaint) => void;
}

export function ComplaintForm({ states, complaintId, initialComplaint, onSaved }: ComplaintFormProps) {
  const router = useRouter();
  const submission = useRef<{ fingerprint: string; key: string } | null>(null);
  const [category, setCategory] = useState<ComplaintCategory>(initialComplaint?.category ?? 'other');
  const [stateId, setStateId] = useState(initialComplaint?.stateId ?? '');
  const [district, setDistrict] = useState(initialComplaint?.district ?? '');
  const [description, setDescription] = useState(initialComplaint?.description ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const fields = { category, stateId, district, description };
      const fingerprint = JSON.stringify(fields);
      if (!complaintId && submission.current?.fingerprint !== fingerprint) {
        submission.current = { fingerprint, key: crypto.randomUUID() };
      }
      const response = await fetch(complaintId ? `/api/complaints/${encodeURIComponent(complaintId)}` : '/api/complaints', {
        method: complaintId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...fields,
          ...(!complaintId ? { idempotencyKey: submission.current?.key } : {}),
        }),
      });
      const body = await response.json() as { complaint?: Complaint; error?: string };
      if (!response.ok || !body.complaint?.id) {
        throw new Error(body.error ?? 'Your complaint could not be submitted. Please try again.');
      }
      if (onSaved) onSaved(body.complaint);
      else router.push(`/complaints/${encodeURIComponent(body.complaint.id)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your complaint could not be submitted. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      {complaintId && <h2 className={styles.formTitle}>Edit pending complaint</h2>}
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
      <Button type="submit" size="lg" isLoading={saving} disabled={!stateId || !district.trim() || description.trim().length < 10}>{complaintId ? 'Save changes' : 'Submit complaint'}</Button>
      <p className={styles.note}>Submissions are visible to you and authorized administrators. A complaint is not an official ECI filing.</p>
    </form>
  );
}
