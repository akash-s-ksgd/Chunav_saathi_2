'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth-context';
import type { State, UserProfile } from '@/types';
import styles from './ProfileEditor.module.css';

const languages = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'kn', label: 'ಕನ್ನಡ' },
] as const;

export function ProfileEditor({ states }: { states: State[] }) {
  const { profile, loading } = useAuth();

  if (loading) return <div className={styles.loading} role="status">Loading your profile…</div>;
  if (!profile) {
    return (
      <section className={styles.error} role="alert">
        <h1>Profile unavailable</h1>
        <p>We could not load your profile. Check your connection and try again.</p>
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>Try again</Button>
      </section>
    );
  }
  return <ProfileFields key={profile.uid} profile={profile} states={states} />;
}

function ProfileFields({ profile, states }: { profile: UserProfile; states: State[] }) {
  const router = useRouter();
  const { updateProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState(profile.displayName ?? '');
  const [stateId, setStateId] = useState(profile.stateId ?? '');
  const [constituency, setConstituency] = useState(profile.constituency ?? '');
  const [language, setLanguage] = useState<UserProfile['language']>(profile.language);
  const [editingEpic, setEditingEpic] = useState(!profile.epicNumber);
  const [epicInput, setEpicInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');
  const checklist = profile.onboardingChecklist;

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await updateProfile({
        displayName: displayName.trim() || null,
        stateId: stateId || null,
        constituency: constituency.trim() || null,
        language,
        ...(editingEpic ? { epicNumber: epicInput.trim().toUpperCase() || null } : {}),
      });
      setEditingEpic(false);
      setEpicInput('');
      setMessage('Your profile was saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Your profile could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteData() {
    const confirmed = window.confirm(
      'Permanently delete your saved profile and all of your complaints? Your Firebase sign-in account will remain, and a new blank profile will be created if you sign in again.'
    );
    if (!confirmed) return;
    setDeleting(true);
    setMessage('');
    let dataDeleted = false;
    try {
      const response = await fetch('/api/profile', { method: 'DELETE' });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Your stored data could not be deleted.');
      dataDeleted = true;
      await signOut();
      router.replace('/');
    } catch (error) {
      setMessage(dataDeleted
        ? 'Your stored profile and complaints were deleted, but sign-out did not complete. Please sign out manually.'
        : error instanceof Error ? error.message : 'Your stored data could not be deleted.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <header className={styles.header}>
        <div><Badge variant="neutral">Your profile</Badge><h1>Voter profile</h1><p>Your profile is private. EPIC values are masked and are never returned in full.</p></div>
        <Link className={styles.linkButton} href="/complaints">My complaints</Link>
      </header>
      <section className={styles.grid}>
        <form className={styles.formCard} onSubmit={saveProfile}>
          <div className={styles.sectionTitle}>Personal details</div>
          <Input label="Full name" placeholder="Enter your name" maxLength={100} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
          <div className={styles.row}>
            <label className={styles.fieldLabel}>State or union territory
              <select className={styles.select} value={stateId} onChange={(event) => setStateId(event.target.value)}>
                <option value="">Select a state or UT</option>
                {states.map((state) => <option value={state.id} key={state.id}>{state.name} ({state.id})</option>)}
              </select>
            </label>
            <Input label="Constituency" placeholder="Enter constituency" maxLength={120} value={constituency} onChange={(event) => setConstituency(event.target.value)} />
          </div>
          <label className={styles.fieldLabel}>Preferred language
            <select className={styles.select} value={language} onChange={(event) => setLanguage(event.target.value as UserProfile['language'])}>
              {languages.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
            </select>
          </label>
          <div className={styles.epicField}>
            <span className={styles.fieldLabel}>EPIC number</span>
            {profile.epicNumber && !editingEpic ? (
              <div className={styles.maskedEpic}><code>{profile.epicNumber}</code><Button type="button" variant="outline" size="sm" onClick={() => setEditingEpic(true)}>Change or remove</Button></div>
            ) : (
              <>
                <Input
                  id="epic-number"
                  label=""
                  aria-label="EPIC number"
                  placeholder="ABC1234567"
                  maxLength={10}
                  value={epicInput}
                  onChange={(event) => setEpicInput(event.target.value.toUpperCase())}
                  hint={profile.epicNumber ? 'Leave blank to remove the saved EPIC.' : 'Format: 3 uppercase letters followed by 7 digits.'}
                />
                {profile.epicNumber && <Button type="button" variant="ghost" size="sm" onClick={() => { setEditingEpic(false); setEpicInput(''); }}>Cancel</Button>}
              </>
            )}
          </div>
          {message && <p className={styles.message} role="status">{message}</p>}
          <Button type="submit" size="lg" isLoading={saving}>Save profile</Button>
        </form>

        <aside className={styles.summaryCard}>
          <div className={styles.sectionTitle}>Onboarding checklist</div>
          <div className={styles.checklist}>
            {([
              { key: 'emailVerified', label: 'Email or phone verified', completed: checklist.emailVerified },
              { key: 'stateSet', label: 'State selected', completed: checklist.stateSet },
              { key: 'mapExplored', label: 'Map explored', completed: checklist.mapExplored },
              { key: 'assistantUsed', label: 'Assistant used', completed: checklist.assistantUsed },
            ]).map((item) => (
              <div key={item.key} className={`${styles.checkItem} ${item.completed ? styles.done : ''}`}>
                <span className={styles.checkMark}>{item.completed ? '✓' : '○'}</span><span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className={styles.summaryBox}><div className={styles.summaryLabel}>Profile completion</div><div className={styles.summaryValue}>{profile.onboardingComplete ? 'Ready' : 'In progress'}</div></div>
          <section className={styles.deleteSection}>
            <h2>Delete my data</h2>
            <p>This permanently removes your saved profile, EPIC, and complaint records. It does not delete your Firebase sign-in account.</p>
            <Button type="button" variant="danger" isLoading={deleting} onClick={deleteData}>Delete my data</Button>
          </section>
        </aside>
      </section>
    </>
  );
}
