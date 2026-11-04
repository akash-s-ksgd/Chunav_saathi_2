'use client';

import { useReducer, useRef } from 'react';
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

interface ComplaintFormState {
  category: ComplaintCategory;
  stateId: string;
  district: string;
  description: string;
  saving: boolean;
  error: string;
}

type ComplaintFormAction =
  | { type: 'field'; field: 'category'; value: ComplaintCategory }
  | { type: 'field'; field: 'stateId' | 'district' | 'description'; value: string }
  | { type: 'saving'; value: boolean }
  | { type: 'error'; value: string };

function complaintFormReducer(state: ComplaintFormState, action: ComplaintFormAction): ComplaintFormState {
  switch (action.type) {
    case 'field':
      if (action.field === 'category') return { ...state, category: action.value };
      return { ...state, [action.field]: action.value };
    case 'saving':
      return { ...state, saving: action.value };
    case 'error':
      return { ...state, error: action.value };
  }
}

interface ComplaintFormProps {
  states: State[];
  complaintId?: string;
  initialComplaint?: Pick<Complaint, 'category' | 'stateId' | 'district' | 'description'>;
  onSaved?: (complaint: Complaint) => void;
}

export function ComplaintForm({ states, complaintId, initialComplaint, onSaved }: ComplaintFormProps) {
  const router = useRouter();
  const submission = useRef<{ fingerprint: string; key: string } | null>(null);
  // Keep the complaint draft and submission state in one reducer to avoid partial updates.
  const [form, dispatch] = useReducer(complaintFormReducer, {
    category: initialComplaint?.category ?? 'other',
    stateId: initialComplaint?.stateId ?? '',
    district: initialComplaint?.district ?? '',
    description: initialComplaint?.description ?? '',
    saving: false,
    error: '',
  });
  const { category, stateId, district, description, saving, error } = form;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: 'saving', value: true });
    dispatch({ type: 'error', value: '' });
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
      dispatch({
        type: 'error',
        value: cause instanceof Error ? cause.message : 'Your complaint could not be submitted. Please try again.',
      });
    } finally {
      dispatch({ type: 'saving', value: false });
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      {complaintId && <h2 className={styles.formTitle}>Edit pending complaint</h2>}
      <label className={styles.field}>Category
        <select required value={category} onChange={(event) => dispatch({ type: 'field', field: 'category', value: event.target.value as ComplaintCategory })}>
          {categories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label className={styles.field}>State or union territory
        <select required value={stateId} onChange={(event) => dispatch({ type: 'field', field: 'stateId', value: event.target.value })}>
          <option value="">Select a state or UT</option>
          {states.map((state) => <option value={state.id} key={state.id}>{state.name}</option>)}
        </select>
      </label>
      <label className={styles.field}>District
        <input required value={district} maxLength={100} onChange={(event) => dispatch({ type: 'field', field: 'district', value: event.target.value })} placeholder="Enter district" />
      </label>
      <label className={styles.field}>What happened?
        <textarea required minLength={10} maxLength={5000} rows={7} value={description} onChange={(event) => dispatch({ type: 'field', field: 'description', value: event.target.value })} placeholder="Describe the issue without including unnecessary personal information." />
        <span className={styles.hint}>{description.length}/5000 characters (minimum 10)</span>
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Button type="submit" size="lg" isLoading={saving} disabled={!stateId || !district.trim() || description.trim().length < 10}>{complaintId ? 'Save changes' : 'Submit complaint'}</Button>
      <p className={styles.note}>Submissions are visible to you and authorized administrators. A complaint is not an official ECI filing.</p>
    </form>
  );
}
