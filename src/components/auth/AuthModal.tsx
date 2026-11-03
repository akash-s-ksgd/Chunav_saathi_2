'use client';

/* ──────────────────────────────────────────────────────────────
 * AuthModal Component
 * Supports:
 * - Email / Password Login with one generic failure message (2.1)
 * - Email / Password Registration with inline validation & verification flow
 * - Check Your Inbox screen with resend button
 * - Password Reset
 * - Phone OTP with RecaptchaVerifier (Firebase test numbers supported)
 * - Google Sign-in
 * - Double-tap safe submission (Q9)
 * ────────────────────────────────────────────────────────────── */

import React, { useState, useEffect, useRef } from 'react';
import { Mail, Lock, Phone, ArrowLeft, RefreshCw, CheckCircle2 } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useAuth, validateEmail, validatePassword } from '@/lib/auth-context';
import { useToast } from '@/components/ui/ToastContext';
import styles from './AuthModal.module.css';

type AuthView = 'login' | 'register' | 'verify-email' | 'forgot-password' | 'phone-otp';

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialView?: AuthView;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialView = 'login',
}) => {
  const [view, setView] = useState<AuthView>(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');

  // Inline validation errors
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Pending states for double-tap safety (Q9)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Phone confirmation holder
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    sendPasswordReset,
    setupPhoneRecaptcha,
    sendPhoneOtp,
    verifyPhoneOtp,
  } = useAuth();

  const { success, error: toastError } = useToast();
  const recaptchaVerifierRef = useRef<ReturnType<typeof setupPhoneRecaptcha> | null>(null);


  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // If user is already logged in and verified, close modal
  useEffect(() => {
    if (user && user.emailVerified && isOpen && view !== 'verify-email') {
      onClose();
    }
  }, [user, isOpen, view, onClose]);

  // Handle Google Sign In
  const handleGoogleSignIn = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      await signInWithGoogle();
      success('Successfully signed in with Google.');
      onClose();
    } catch {
      setFormError('Google sign-in was cancelled or encountered an error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Email Login
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    setEmailError(emailErr);
    setPasswordError(passErr);

    if (emailErr || passErr) return;

    setIsSubmitting(true);
    setFormError(null);

    const res = await signInWithEmail(email, password);
    setIsSubmitting(false);

    if (res.success) {
      success('Welcome back to ChunavSaathi.');
      onClose();
    } else {
      setFormError(res.error || 'Invalid credentials. Please try again.');
    }
  };

  // Handle Email Register
  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    setEmailError(emailErr);
    setPasswordError(passErr);

    if (emailErr || passErr) return;

    setIsSubmitting(true);
    setFormError(null);

    const res = await signUpWithEmail(email, password);
    setIsSubmitting(false);

    if (res.success) {
      setView('verify-email');
      setResendCooldown(60);
      success('Account created. Verification email sent.');
    } else {
      setFormError(res.error || 'Registration failed. Please check your details.');
    }
  };

  // Handle Resend Verification Email
  const handleResendVerification = async () => {
    if (isSubmitting || resendCooldown > 0) return;
    setIsSubmitting(true);
    const res = await resendVerificationEmail();
    setIsSubmitting(false);

    if (res.success) {
      setResendCooldown(60);
      success('Verification email resent. Please check your inbox.');
    } else {
      toastError(res.error || 'Failed to resend email.');
    }
  };

  // Handle Password Reset
  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailErr = validateEmail(email);
    setEmailError(emailErr);
    if (emailErr) return;

    setIsSubmitting(true);
    setFormError(null);

    await sendPasswordReset(email);
    setIsSubmitting(false);
    success('If an account exists for this email, password reset instructions have been sent.');
    setView('login');
  };

  // Handle Phone OTP Request
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!phoneNumber || phoneNumber.length < 10) {
      setFormError('Please enter a valid phone number with country code (e.g., +919876543210).');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (!recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current = setupPhoneRecaptcha('recaptcha-container');
      }
      const confirmation = await sendPhoneOtp(phoneNumber, recaptchaVerifierRef.current);
      setConfirmationResult(confirmation);
      success('OTP code sent to your phone number.');
    } catch {
      setFormError('Failed to send verification code. Please check the number format and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Verify Phone OTP
  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !confirmationResult) return;

    if (!otpCode || otpCode.length < 6) {
      setFormError('Please enter the 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const res = await verifyPhoneOtp(confirmationResult, otpCode);
    setIsSubmitting(false);

    if (res.success) {
      success('Phone verification successful.');
      onClose();
    } else {
      setFormError(res.error || 'Invalid code. Please try again.');
    }
  };

  // Modal Title by View
  const getTitle = () => {
    switch (view) {
      case 'register':
        return 'Create an Account';
      case 'verify-email':
        return 'Check Your Inbox';
      case 'forgot-password':
        return 'Reset Password';
      case 'phone-otp':
        return 'Phone Sign-In';
      case 'login':
      default:
        return 'Sign In to ChunavSaathi';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={getTitle()}>
      <div className={styles.container}>
        {/* Top Disclaimer reminder */}
        <p className={styles.notice}>
          ChunavSaathi is an independent student voter information project.
        </p>

        {formError && (
          <div className={styles.errorBanner} role="alert">
            {formError}
          </div>
        )}

        {/* ── View 1: Login ───────────────────────────────────── */}
        {view === 'login' && (
          <form onSubmit={handleEmailLogin} className={styles.form} noValidate>
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              error={emailError}
              placeholder="you@example.com"
              autoComplete="email"
              leftIcon={<Mail size={18} />}
              required
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              error={passwordError}
              placeholder="••••••••"
              autoComplete="current-password"
              leftIcon={<Lock size={18} />}
              required
            />

            <div className={styles.rowBetween}>
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => setView('forgot-password')}
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className={styles.submitBtn}
            >
              Sign In
            </Button>

            <div className={styles.divider}>
              <span>or</span>
            </div>

            <div className={styles.altButtons}>
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
              >
                Continue with Google
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => setView('phone-otp')}
                leftIcon={<Phone size={18} />}
              >
                Sign in with Phone OTP
              </Button>
            </div>

            <p className={styles.switchPrompt}>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => setView('register')}
              >
                Create one now
              </button>
            </p>
          </form>
        )}

        {/* ── View 2: Register ────────────────────────────────── */}
        {view === 'register' && (
          <form onSubmit={handleEmailRegister} className={styles.form} noValidate>
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              error={emailError}
              placeholder="you@example.com"
              autoComplete="email"
              leftIcon={<Mail size={18} />}
              required
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              error={passwordError}
              placeholder="Minimum 8 characters (letters & numbers)"
              hint="Must be at least 8 characters with at least one letter and one number."
              autoComplete="new-password"
              leftIcon={<Lock size={18} />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className={styles.submitBtn}
            >
              Create Account
            </Button>

            <div className={styles.divider}>
              <span>or</span>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
            >
              Sign up with Google
            </Button>

            <p className={styles.switchPrompt}>
              Already have an account?{' '}
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => setView('login')}
              >
                Sign in
              </button>
            </p>
          </form>
        )}

        {/* ── View 3: Check Your Inbox (Email Verification) ───── */}
        {view === 'verify-email' && (
          <div className={styles.verifyBox}>
            <div className={styles.verifyIcon}>
              <CheckCircle2 size={44} />
            </div>

            <h3 className={styles.verifyHeading}>Verification link sent</h3>
            <p className={styles.verifyText}>
              We sent a verification email to <strong>{email || user?.email}</strong>.
              Please click the link in your email to activate your account.
            </p>

            <div className={styles.verifyActions}>
              <Button
                variant="primary"
                onClick={handleResendVerification}
                disabled={resendCooldown > 0 || isSubmitting}
                isLoading={isSubmitting}
                leftIcon={<RefreshCw size={18} />}
              >
                {resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : 'Resend Verification Email'}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  // Reload user to verify
                  user?.reload().then(() => {
                    if (user.emailVerified) {
                      success('Email verified successfully.');
                      onClose();
                    } else {
                      setFormError('Email not yet verified. Please click the link in your inbox.');
                    }
                  });
                }}
              >
                I&apos;ve verified my email
              </Button>
            </div>
          </div>
        )}

        {/* ── View 4: Forgot Password ─────────────────────────── */}
        {view === 'forgot-password' && (
          <form onSubmit={handlePasswordReset} className={styles.form} noValidate>
            <p className={styles.helperText}>
              Enter your email address and we will send you a link to reset your password.
            </p>

            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              error={emailError}
              placeholder="you@example.com"
              leftIcon={<Mail size={18} />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className={styles.submitBtn}
            >
              Send Reset Link
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setView('login')}
              leftIcon={<ArrowLeft size={18} />}
            >
              Back to Sign In
            </Button>
          </form>
        )}

        {/* ── View 5: Phone OTP ───────────────────────────────── */}
        {view === 'phone-otp' && (
          <div className={styles.form}>
            <div className={styles.demoNote}>
              <Badge variant="demo">Demo Testing</Badge>
              <span>Use Firebase test phone numbers configured in your project console.</span>
            </div>

            <div id="recaptcha-container" />

            {!confirmationResult ? (
              <form onSubmit={handleSendPhoneOtp} className={styles.form}>
                <Input
                  label="Phone Number"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+919876543210"
                  hint="Include country code (e.g. +91 for India)."
                  leftIcon={<Phone size={18} />}
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  className={styles.submitBtn}
                >
                  Send Verification Code
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setView('login')}
                  leftIcon={<ArrowLeft size={18} />}
                >
                  Back to Sign In
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyPhoneOtp} className={styles.form}>
                <Input
                  label="6-Digit Verification Code"
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  className={styles.submitBtn}
                >
                  Verify &amp; Sign In
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setConfirmationResult(null)}
                >
                  Use a different phone number
                </Button>
              </form>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
