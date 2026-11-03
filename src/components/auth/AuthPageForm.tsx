'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Mail, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastContext';
import { useAuth, validateEmail, validatePassword } from '@/lib/auth-context';
import styles from './AuthPageForm.module.css';

type AuthMode = 'login' | 'register';
type FormView = 'credentials' | 'verify-email' | 'forgot-password';

export function AuthPageForm({ mode, returnTo = '/' }: { mode: AuthMode; returnTo?: string }) {
  const router = useRouter();
  const { success } = useToast();
  const {
    user,
    googleSignInError,
    googleSignInRedirectCompleted,
    clearGoogleSignInError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    sendPasswordReset,
    refreshToken,
  } = useAuth();
  const [view, setView] = useState<FormView>('credentials');
  const returnPath = returnTo;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const handledRedirect = useRef(false);

  const finishSignIn = useCallback(() => {
    router.replace(returnPath);
    router.refresh();
  }, [returnPath, router]);

  useEffect(() => {
    if (!googleSignInRedirectCompleted || !user || handledRedirect.current) return;
    handledRedirect.current = true;
    success('You are signed in.');
    finishSignIn();
  }, [finishSignIn, googleSignInRedirectCompleted, success, user]);

  async function handleGoogleSignIn() {
    if (busy) return;
    setBusy(true);
    setFormError(null);
    try {
      await signInWithGoogle();
      success('You are signed in.');
      finishSignIn();
    } catch (error: unknown) {
      setFormError(error instanceof Error
        ? error.message
        : 'Google sign-in could not be completed. Please try again or use email and password.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    clearGoogleSignInError();
    const nextEmailError = validateEmail(email);
    const nextPasswordError = mode === 'register' || view === 'credentials' && mode === 'login'
      ? validatePassword(password)
      : null;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) return;

    setBusy(true);
    setFormError(null);
    try {
      if (view === 'forgot-password') {
        const result = await sendPasswordReset(email);
        if (!result.success) {
          setFormError(result.error || 'Password reset could not be requested. Please try again.');
          return;
        }
        success('If an account exists for this email, password reset instructions have been sent.');
        setView('credentials');
        return;
      }

      if (mode === 'register') {
        const result = await signUpWithEmail(email, password);
        if (!result.success) {
          setFormError(result.error || 'Your account could not be created. Please try again.');
          return;
        }
        setView('verify-email');
        success('Your account was created. Check your inbox for the verification link.');
        return;
      }

      const result = await signInWithEmail(email, password);
      if (!result.success) {
        setFormError(result.error || 'We could not sign you in. Check your details and try again.');
        return;
      }
      if (!result.verified) {
        setView('verify-email');
        setFormError('Verify your email address before continuing. You can resend the verification link below.');
        return;
      }
      success('Welcome back to ChunavSaathi.');
      finishSignIn();
    } catch {
      setFormError('This request could not be completed. Please try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerification() {
    if (busy) return;
    setBusy(true);
    setFormError(null);
    try {
      const result = await resendVerificationEmail();
      if (!result.success) {
        setFormError(result.error || 'We could not send the verification email. Please try again.');
        return;
      }
      success('Verification email sent. Check your inbox.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifiedCheck() {
    if (busy || !user) return;
    setBusy(true);
    setFormError(null);
    try {
      await user.reload();
      if (user.emailVerified || user.phoneNumber) {
        await refreshToken();
        success('Your email is verified.');
        finishSignIn();
      } else {
        setFormError('We do not see a verified email yet. Open the link in your inbox, then try again.');
      }
    } catch {
      setFormError('Verification status could not be refreshed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const registering = mode === 'register';

  return (
    <section className={styles.card} aria-labelledby="auth-title">
      <div className={styles.heading}>
        <p className={styles.eyebrow}>Independent voter information</p>
        <h1 id="auth-title">
          {view === 'verify-email' ? 'Verify your email' : view === 'forgot-password' ? 'Reset your password' : registering ? 'Create your account' : 'Sign in'}
        </h1>
        <p>
          {view === 'verify-email'
            ? `We sent a verification link to ${user?.email || email}. Verify before opening protected account features.`
            : view === 'forgot-password'
              ? 'Enter your email and we will send reset instructions if an account exists.'
              : registering
                ? 'Save your voter profile and keep your civic information in one place.'
                : 'Continue to your profile and saved civic information.'}
        </p>
      </div>

      {(formError ?? googleSignInError) && (
        <div className={styles.error} role="alert">{formError ?? googleSignInError}</div>
      )}

      {view === 'verify-email' ? (
        <div className={styles.verifyActions}>
          <div className={styles.verifyIcon}><CheckCircle2 size={28} aria-hidden="true" /></div>
          <Button type="button" onClick={handleVerifiedCheck} isLoading={busy}>I verified my email</Button>
          <Button type="button" variant="outline" onClick={handleResendVerification} disabled={busy}>Resend verification link</Button>
          <button type="button" className={styles.textButton} onClick={() => setView('credentials')}>Back to sign in</button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Input
            label="Email address"
            type="email"
            value={email}
            autoComplete="email"
            placeholder="you@example.com"
            leftIcon={<Mail size={18} aria-hidden="true" />}
            error={emailError}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError(null);
            }}
            required
          />

          {view !== 'forgot-password' && (
            <Input
              label="Password"
              type="password"
              value={password}
              autoComplete={registering ? 'new-password' : 'current-password'}
              placeholder={registering ? 'At least 8 characters' : 'Enter your password'}
              hint={registering ? 'Use at least 8 characters with a letter and a number.' : undefined}
              leftIcon={<Lock size={18} aria-hidden="true" />}
              error={passwordError}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError(null);
              }}
              required
            />
          )}

          {!registering && view === 'credentials' && (
            <button type="button" className={styles.textButton} onClick={() => { setFormError(null); setView('forgot-password'); }}>
              Forgot password?
            </button>
          )}

          <Button type="submit" isLoading={busy}>
            {view === 'forgot-password' ? 'Send reset link' : registering ? 'Create account' : 'Sign in'}
          </Button>

          {view === 'credentials' && (
            <>
              <div className={styles.divider}><span>or</span></div>
              <Button type="button" variant="outline" onClick={handleGoogleSignIn} disabled={busy}>
                Continue with Google
              </Button>
            </>
          )}
        </form>
      )}

      <p className={styles.switchPrompt}>
        {registering ? 'Already have an account?' : 'New to ChunavSaathi?'}{' '}
        <Link href={`${registering ? '/login' : '/register'}?returnTo=${encodeURIComponent(returnPath)}`}>
          {registering ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
      <p className={styles.disclaimer}>
        ChunavSaathi is independent and is not affiliated with the Election Commission of India.
      </p>
    </section>
  );
}
