'use client';

import { useEffect, useRef, useState } from 'react';
import type { RecaptchaVerifier } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getReauthenticationErrorMessage, useAuth } from '@/lib/auth-context';
import { isValidEpic, normalizeEpic } from '@/lib/epic-validation';
import type { State, UserProfile } from '@/types';
import styles from './ProfileEditor.module.css';

const languages = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'kn', label: 'ಕನ್ನಡ' },
] as const;

function firebaseErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return 'auth/unknown';
}

function friendlyError(error: unknown, fallback: string): string {
  const code = firebaseErrorCode(error);
  if (code !== 'auth/unknown') return getReauthenticationErrorMessage(code);
  if (error instanceof TypeError) return 'A network error interrupted the request. Check your connection and try again.';
  return error instanceof Error ? error.message : fallback;
}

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
  const {
    user,
    updateProfile,
    signOut,
    refreshToken,
    reauthenticateWithPassword,
    reauthenticateWithGoogle,
    setupPhoneRecaptcha,
    sendPhoneReauthenticationCode,
    confirmPhoneReauthentication,
  } = useAuth();
  const [displayName, setDisplayName] = useState(profile.displayName ?? '');
  const [stateId, setStateId] = useState(profile.stateId ?? '');
  const [constituency, setConstituency] = useState(profile.constituency ?? '');
  const [language, setLanguage] = useState<UserProfile['language']>(profile.language);
  const [editingEpic, setEditingEpic] = useState(!profile.epicNumber);
  const [epicInput, setEpicInput] = useState('');
  const [epicModified, setEpicModified] = useState(false);
  const [revealedEpic, setRevealedEpic] = useState<string | null>(null);
  const [revealingEpic, setRevealingEpic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneVerificationId, setPhoneVerificationId] = useState<string | null>(null);
  const [sendingPhoneCode, setSendingPhoneCode] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const pendingSave = useRef<{ fingerprint: string; key: string } | null>(null);
  const phoneVerifier = useRef<RecaptchaVerifier | null>(null);
  const checklist = profile.onboardingChecklist;

  const isDirty = displayName !== (profile.displayName ?? '')
    || stateId !== (profile.stateId ?? '')
    || constituency !== (profile.constituency ?? '')
    || language !== profile.language
    || epicModified;

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [isDirty]);

  useEffect(() => {
    if (!toastMessage) return;
    const timeout = window.setTimeout(() => setToastMessage(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  useEffect(() => () => phoneVerifier.current?.clear(), []);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !isDirty) return;
    const normalizedEpic = normalizeEpic(epicInput);
    if (editingEpic && epicModified && normalizedEpic && !isValidEpic(normalizedEpic)) {
      setErrorMessage('EPIC must use 3 letters followed by 7 digits.');
      return;
    }
    setSaving(true);
    setErrorMessage('');
    setToastMessage('');
    const data = {
      displayName: displayName.trim() || null,
      stateId: stateId || null,
      constituency: constituency.trim() || null,
      language,
      ...(editingEpic && epicModified ? { epicNumber: normalizedEpic || null } : {}),
    };
    const fingerprint = JSON.stringify(data);
    const idempotencyKey = pendingSave.current?.fingerprint === fingerprint
      ? pendingSave.current.key
      : window.crypto.randomUUID();
    pendingSave.current = { fingerprint, key: idempotencyKey };

    try {
      await updateProfile(data, idempotencyKey);
      setEditingEpic(false);
      setEpicInput('');
      setEpicModified(false);
      setRevealedEpic(null);
      pendingSave.current = null;
      setToastMessage('Your profile was saved.');
    } catch (error) {
      setErrorMessage(friendlyError(error, 'Your profile could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  async function toggleEpicReveal() {
    if (revealedEpic) {
      setRevealedEpic(null);
      return;
    }
    if (revealingEpic) return;
    setRevealingEpic(true);
    setErrorMessage('');
    try {
      const currentToken = await refreshToken();
      if (!currentToken) throw new Error('Please sign in again to view your saved EPIC.');
      const response = await fetch('/api/profile?revealEpic=true', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      const result = await response.json() as { profile?: UserProfile; error?: string };
      if (!response.ok || !result.profile) throw new Error(result.error ?? 'The EPIC could not be revealed.');
      setRevealedEpic(result.profile.epicNumber);
    } catch (error) {
      setErrorMessage(friendlyError(error, 'The EPIC could not be revealed. Please try again.'));
    } finally {
      setRevealingEpic(false);
    }
  }

  function clearPhoneVerifier() {
    phoneVerifier.current?.clear();
    phoneVerifier.current = null;
  }

  async function requestPhoneCode() {
    if (sendingPhoneCode) return;
    setSendingPhoneCode(true);
    setErrorMessage('');
    try {
      phoneVerifier.current = setupPhoneRecaptcha('profile-delete-recaptcha');
      setPhoneVerificationId(await sendPhoneReauthenticationCode(phoneVerifier.current));
    } catch (error) {
      clearPhoneVerifier();
      setErrorMessage(getReauthenticationErrorMessage(firebaseErrorCode(error)));
    } finally {
      setSendingPhoneCode(false);
    }
  }

  async function deleteAfterReauthentication(reauthenticate: () => Promise<void>) {
    if (deleting) return;
    setDeleting(true);
    setErrorMessage('');
    try {
      await reauthenticate();
      const freshToken = await refreshToken();
      if (!freshToken) throw new Error('Your session expired. Please sign in again and retry.');
      const response = await fetch('/api/profile', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${freshToken}` },
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Your account and stored data could not be deleted.');
      clearPhoneVerifier();
      await signOut();
      router.replace('/');
    } catch (error) {
      setErrorMessage(friendlyError(error, 'Your account and stored data could not be deleted.'));
    } finally {
      setDeleting(false);
    }
  }

  async function confirmPhoneCode() {
    if (!phoneVerificationId) return;
    await deleteAfterReauthentication(
      () => confirmPhoneReauthentication(phoneVerificationId, phoneCode)
    );
  }

  const hasPasswordProvider = user?.providerData.some((provider) => provider.providerId === 'password') ?? false;
  const hasGoogleProvider = user?.providerData.some((provider) => provider.providerId === 'google.com') ?? false;
  const hasPhoneProvider = user?.providerData.some((provider) => provider.providerId === 'phone') ?? false;

  return (
    <>
      <header className={styles.header}>
        <div>
          <Badge variant="neutral">Your profile</Badge>
          <h1>Voter profile</h1>
          <p>Your profile is private. EPIC values are masked until you choose to reveal them.</p>
        </div>
        <Link
          className={styles.linkButton}
          href="/complaints"
          onClick={(event) => {
            if (isDirty && !window.confirm('You have unsaved profile changes. Leave this page?')) event.preventDefault();
          }}
        >
          My complaints
        </Link>
      </header>
      <section className={styles.grid}>
        <form className={styles.formCard} onSubmit={saveProfile}>
          <div className={styles.sectionTitle}>Personal details</div>
          <Input label="Full name" placeholder="Enter your name" maxLength={100} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
          <div className={styles.row}>
            <label className={styles.fieldLabel}>State or union territory
              <select className={styles.select} value={stateId} onChange={(event) => {
                setStateId(event.target.value);
                setConstituency('');
              }}>
                <option value="">Select a state or UT</option>
                {states.map((state) => <option value={state.id} key={state.id}>{state.name} ({state.id})</option>)}
              </select>
            </label>
            <Input
              label="Constituency"
              placeholder={stateId ? 'Enter constituency name' : 'Select a state first'}
              maxLength={120}
              value={constituency}
              disabled={!stateId}
              onChange={(event) => setConstituency(event.target.value)}
              hint={stateId ? 'Manual entry; this is not verified against official constituency records.' : undefined}
            />
          </div>
          <label className={styles.fieldLabel}>Preferred language
            <select className={styles.select} value={language} onChange={(event) => setLanguage(event.target.value as UserProfile['language'])}>
              {languages.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
            </select>
          </label>
          <div className={styles.epicField}>
            <span className={styles.fieldLabel}>EPIC number (optional)</span>
            {profile.epicNumber && !editingEpic ? (
              <div className={styles.maskedEpic}>
                <code>{revealedEpic ?? profile.epicNumber}</code>
                <Button type="button" variant="outline" size="sm" isLoading={revealingEpic} onClick={toggleEpicReveal}>
                  {revealedEpic ? 'Hide' : 'Reveal'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => {
                  setEditingEpic(true);
                  setRevealedEpic(null);
                  setEpicInput('');
                  setEpicModified(false);
                }}>
                  Change or remove
                </Button>
              </div>
            ) : (
              <>
                <Input
                  id="epic-number"
                  label=""
                  aria-label="EPIC number"
                  placeholder="ABC1234567"
                  maxLength={10}
                  value={epicInput}
                  onChange={(event) => {
                    setEpicInput(event.target.value.toUpperCase());
                    setEpicModified(true);
                  }}
                  hint="Format: 3 letters followed by 7 digits. We do not verify it against the official electoral roll."
                />
                <a className={styles.officialLink} href="https://electoralsearch.eci.gov.in/" target="_blank" rel="noopener noreferrer">
                  Search the official ECI voter roll
                </a>
                {profile.epicNumber && (
                  <div className={styles.epicActions}>
                    <Button type="button" variant="outline" size="sm" onClick={() => {
                      setEpicInput('');
                      setEpicModified(true);
                    }}>
                      Remove saved EPIC
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => {
                      setEditingEpic(false);
                      setEpicInput('');
                      setEpicModified(false);
                    }}>
                      Cancel
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
          {isDirty && <p className={styles.unsavedNotice} role="status">You have unsaved changes. Leaving this page may discard them.</p>}
          {errorMessage && <p className={styles.errorMessage} role="alert">{errorMessage}</p>}
          <Button type="submit" size="lg" isLoading={saving} disabled={!isDirty || saving}>Save profile</Button>
        </form>

        <aside className={styles.summaryCard}>
          <div className={styles.sectionTitle}>Onboarding checklist</div>
          <div className={styles.checklist}>
            {([
              { key: 'emailVerified', label: 'Email or phone verified', completed: checklist.emailVerified },
              { key: 'stateSet', label: 'State selected', completed: checklist.stateSet },
              { key: 'epicAdded', label: 'Optional EPIC added', completed: Boolean(profile.epicNumber) },
              { key: 'mapExplored', label: 'Map explored', completed: checklist.mapExplored },
              { key: 'assistantUsed', label: 'Assistant used', completed: checklist.assistantUsed },
            ]).map((item) => (
              <div key={item.key} className={`${styles.checkItem} ${item.completed ? styles.done : ''}`}>
                <span className={styles.checkMark} aria-hidden="true">{item.completed ? '✓' : '○'}</span><span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className={styles.summaryBox}><div className={styles.summaryLabel}>Profile completion</div><div className={styles.summaryValue}>{profile.onboardingComplete ? 'Ready' : 'In progress'}</div></div>
          <section className={styles.deleteSection}>
            <h2>Delete my data and account</h2>
            <p>This permanently deletes your profile, EPIC, complaints, and Firebase sign-in account. You must confirm your identity first.</p>
            {!showDeleteConfirmation ? (
              <Button type="button" variant="danger" onClick={() => {
                setShowDeleteConfirmation(true);
                setErrorMessage('');
              }}>
                Delete my data and account
              </Button>
            ) : (
              <div className={styles.deleteConfirmation} role="group" aria-labelledby="delete-confirmation-title">
                <h3 id="delete-confirmation-title">Confirm account deletion</h3>
                <p>This cannot be undone. Reauthenticate with one of the methods linked to your account.</p>
                {hasPasswordProvider && (
                  <div className={styles.deleteMethod}>
                    <Input
                      label="Account password"
                      type="password"
                      autoComplete="current-password"
                      value={deletePassword}
                      onChange={(event) => setDeletePassword(event.target.value)}
                    />
                    <Button
                      type="button"
                      variant="danger"
                      isLoading={deleting}
                      disabled={!deletePassword}
                      onClick={() => void deleteAfterReauthentication(() => reauthenticateWithPassword(deletePassword))}
                    >
                      Confirm with password
                    </Button>
                  </div>
                )}
                {hasGoogleProvider && (
                  <Button
                    type="button"
                    variant="danger"
                    isLoading={deleting}
                    onClick={() => void deleteAfterReauthentication(reauthenticateWithGoogle)}
                  >
                    Confirm with Google
                  </Button>
                )}
                {hasPhoneProvider && user?.phoneNumber && (
                  <div className={styles.deleteMethod}>
                    <div id="profile-delete-recaptcha" />
                    {!phoneVerificationId ? (
                      <Button type="button" variant="outline" isLoading={sendingPhoneCode} onClick={() => void requestPhoneCode()}>
                        Send confirmation code by SMS
                      </Button>
                    ) : (
                      <>
                        <Input
                          label="SMS confirmation code"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={10}
                          value={phoneCode}
                          onChange={(event) => setPhoneCode(event.target.value)}
                        />
                        <Button
                          type="button"
                          variant="danger"
                          isLoading={deleting}
                          disabled={!phoneCode.trim()}
                          onClick={() => void confirmPhoneCode()}
                        >
                          Confirm with SMS
                        </Button>
                        <Button type="button" variant="ghost" disabled={sendingPhoneCode || deleting} onClick={() => {
                          clearPhoneVerifier();
                          setPhoneVerificationId(null);
                          setPhoneCode('');
                          void requestPhoneCode();
                        }}>
                          Request a new code
                        </Button>
                      </>
                    )}
                  </div>
                )}
                {!hasPasswordProvider && !hasGoogleProvider && !hasPhoneProvider && (
                  <p>This sign-in method cannot be reauthenticated here. Please contact support before deleting the account.</p>
                )}
                <Button type="button" variant="ghost" disabled={deleting} onClick={() => {
                  clearPhoneVerifier();
                  setShowDeleteConfirmation(false);
                  setDeletePassword('');
                  setPhoneCode('');
                  setPhoneVerificationId(null);
                  setErrorMessage('');
                }}>
                  Cancel
                </Button>
              </div>
            )}
          </section>
        </aside>
      </section>
      {toastMessage && <div className={styles.toast} role="status" aria-live="polite">{toastMessage}</div>}
    </>
  );
}
