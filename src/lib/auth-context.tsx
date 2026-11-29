'use client';

/* ──────────────────────────────────────────────────────────────
 * Auth Context & Provider (Firebase Client)
 * Handles:
 * - Google Sign-in
 * - Email + Password with sendEmailVerification & resend
 * - Password Reset
 * - Phone OTP with RecaptchaVerifier
 * - Inline validation (email, password >= 8 chars with letter + number)
 * - Generic message for failed login (Phase 2.1)
 * - Firestore UserProfile synchronization
 * ────────────────────────────────────────────────────────────── */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  onIdTokenChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  getIdToken,
  EmailAuthProvider,
  PhoneAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase-client';
import type { UserProfile } from '@/types';
import type { ProfileUpdateInput } from '@/lib/profile-validation';

// Validation helpers
export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required.';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email.trim())) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  token: string | null;
  isVerified: boolean;
  isAdmin: boolean;
  googleSignInError: string | null;
  googleSignInRedirectCompleted: boolean;
  clearGoogleSignInError: () => void;

  // Actions
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<{ success: boolean; verified?: boolean; error?: string }>;
  signUpWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  setupPhoneRecaptcha: (containerId: string) => RecaptchaVerifier;
  sendPhoneOtp: (phoneNumber: string, verifier: RecaptchaVerifier) => Promise<ConfirmationResult>;
  verifyPhoneOtp: (confirmationResult: ConfirmationResult, code: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (data: ProfileUpdateInput, idempotencyKey: string) => Promise<void>;
  reauthenticateWithPassword: (password: string) => Promise<void>;
  reauthenticateWithGoogle: () => Promise<void>;
  sendPhoneReauthenticationCode: (verifier: RecaptchaVerifier) => Promise<string>;
  confirmPhoneReauthentication: (verificationId: string, code: string) => Promise<void>;
  refreshToken: () => Promise<string | null>;
}

function getFirebaseErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return 'auth/unknown';
}

export function getGoogleSignInErrorMessage(code: string): string {
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'This site is not authorized for Google sign-in. Please contact the site administrator.';
    case 'auth/popup-blocked':
      return 'Your browser blocked sign-in. Allow pop-ups for this site and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before it finished.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled for this project. Please contact the site administrator.';
    case 'auth/network-request-failed':
      return 'A network error interrupted Google sign-in. Check your connection and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already linked to another sign-in method. Sign in with that method instead.';
    default:
      return 'Google sign-in could not be completed. Please try again or use email and password.';
  }
}

export function getReauthenticationErrorMessage(code: string): string {
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-verification-code':
      return 'Those sign-in details could not be verified. Check them and try again.';
    case 'auth/code-expired':
      return 'That verification code expired. Request a new code and try again.';
    case 'auth/popup-closed-by-user':
      return 'The sign-in confirmation was cancelled.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the confirmation window. Allow pop-ups and try again.';
    case 'auth/network-request-failed':
      return 'A network error interrupted confirmation. Check your connection and try again.';
    case 'auth/too-many-requests':
      return 'There have been too many attempts. Wait a little while and try again.';
    default:
      return 'Your sign-in could not be confirmed. Please try again.';
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [token, setToken] = useState<string | null>(null);
  const [googleSignInError, setGoogleSignInError] = useState<string | null>(null);
  const [googleSignInRedirectCompleted, setGoogleSignInRedirectCompleted] = useState(false);

  // Sync token and profile
  const syncUserData = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUser(null);
      setProfile(null);
      setToken(null);
      setLoading(false);
      // Remove token cookie
      document.cookie = 'cs_token=; path=/; max-age=0; SameSite=Lax';
      return;
    }

    setProfile(null);
    try {
      const idToken = await getIdToken(firebaseUser, false);
      setToken(idToken);
      // Set short-lived session cookie for server components/routes
      document.cookie = `cs_token=${encodeURIComponent(idToken)}; path=/; max-age=3600; SameSite=Lax`;

      if (firebaseUser.emailVerified || firebaseUser.phoneNumber) {
        const response = await fetch('/api/profile', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const result = await response.json() as { profile?: UserProfile; error?: string };
        if (!response.ok || !result.profile) {
          throw new Error(result.error ?? 'Could not load your profile.');
        }
        setProfile(result.profile);
      } else {
        setProfile(null);
      }
    } catch (err) {
      console.error('Error synchronizing user data:', err);
      setProfile(null);
    } finally {
      setUser(firebaseUser);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      syncUserData(firebaseUser);
    });
    const unsubscribeIdToken = onIdTokenChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const idToken = await getIdToken(currentUser, true);
          setToken(idToken);
          // Set short-lived session cookie for server components/routes
          document.cookie = `cs_token=${encodeURIComponent(idToken)}; path=/; max-age=3600; SameSite=Lax`;
        } catch (error) {
          console.error('Error syncing id token:', error);
        }
      }
    });
    getRedirectResult(auth).then((result) => {
      if (active && result) setGoogleSignInRedirectCompleted(true);
    }).catch((error: unknown) => {
      if (!active) return;
      const code = getFirebaseErrorCode(error);
      if (process.env.NODE_ENV !== 'production') {
        console.error('Google redirect sign-in failed:', code);
      }
      setGoogleSignInError(getGoogleSignInErrorMessage(code));
    });
    return () => {
      active = false;
      unsubscribe();
      unsubscribeIdToken();
    };
  }, [syncUserData]);

  const refreshToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    const newToken = await getIdToken(auth.currentUser, true);
    setToken(newToken);
    document.cookie = `cs_token=${encodeURIComponent(newToken)}; path=/; max-age=3600; SameSite=Lax`;
    return newToken;
  };

  const signInWithGoogle = async () => {
    setGoogleSignInError(null);
    setGoogleSignInRedirectCompleted(false);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncUserData(result.user);
    } catch (error: unknown) {
      const code = getFirebaseErrorCode(error);
      if (process.env.NODE_ENV !== 'production') {
        console.error('Google sign-in failed:', code);
      }
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectError: unknown) {
          const redirectCode = getFirebaseErrorCode(redirectError);
          if (process.env.NODE_ENV !== 'production') {
            console.error('Google redirect fallback failed:', redirectCode);
          }
          const message = getGoogleSignInErrorMessage(redirectCode);
          setGoogleSignInError(message);
          throw new Error(message);
        }
      }
      const message = getGoogleSignInErrorMessage(code);
      setGoogleSignInError(message);
      throw new Error(message);
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), pass);
      await syncUserData(result.user);
      return { success: true, verified: result.user.emailVerified || Boolean(result.user.phoneNumber) };
    } catch {
      // 2.1: One generic message for a failed login
      return {
        success: false,
        error: 'Invalid email or password. Please check your credentials and try again.',
      };
    }
  };

  const signUpWithEmail = async (email: string, pass: string) => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      // Send email verification immediately
      await sendEmailVerification(result.user);
      await syncUserData(result.user);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error && err.message.includes('email-already-in-use')
        ? 'An account with this email already exists. Please sign in.'
        : 'Could not create account. Please check your details and try again.';
      return { success: false, error: message };
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) {
      return { success: false, error: 'Please sign in first.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { success: true };
    } catch {
      return {
        success: false,
        error: 'Unable to send verification email. Please try again in a few moments.',
      };
    }
  };

  const sendPasswordReset = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch {
      // Generic message to avoid email enumeration
      return {
        success: true, // Show success anyway so user checks their inbox if valid
      };
    }
  };

  const setupPhoneRecaptcha = (containerId: string): RecaptchaVerifier => {
    return new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved
      },
    });
  };

  const sendPhoneOtp = async (
    phoneNumber: string,
    verifier: RecaptchaVerifier
  ): Promise<ConfirmationResult> => {
    return signInWithPhoneNumber(auth, phoneNumber, verifier);
  };

  const verifyPhoneOtp = async (
    confirmationResult: ConfirmationResult,
    code: string
  ) => {
    try {
      const result = await confirmationResult.confirm(code);
      await syncUserData(result.user);
      return { success: true };
    } catch {
      return {
        success: false,
        error: 'The verification code entered is incorrect or has expired.',
      };
    }
  };

  const signOut = async () => {
    await fbSignOut(auth);
    setUser(null);
    setProfile(null);
    setToken(null);
    document.cookie = 'cs_token=; path=/; max-age=0; SameSite=Lax';
  };

  const updateProfile = async (data: ProfileUpdateInput, idempotencyKey: string) => {
    if (!user) throw new Error('Please sign in to update your profile.');
    const response = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(data),
    });
    const result = await response.json() as { profile?: UserProfile; error?: string };
    if (!response.ok || !result.profile) {
      throw new Error(result.error ?? 'Could not update your profile.');
    }
    setProfile(result.profile);
  };

  const reauthenticateWithPassword = async (password: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser?.email) throw new Error('This account does not have an email sign-in method.');
    await reauthenticateWithCredential(
      currentUser,
      EmailAuthProvider.credential(currentUser.email, password)
    );
    await refreshToken();
  };

  const reauthenticateWithGoogle = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Please sign in again before deleting your account.');
    await reauthenticateWithPopup(currentUser, googleProvider);
    await refreshToken();
  };

  const sendPhoneReauthenticationCode = async (verifier: RecaptchaVerifier) => {
    const currentUser = auth.currentUser;
    if (!currentUser?.phoneNumber) throw new Error('This account does not have a phone sign-in method.');
    return new PhoneAuthProvider(auth).verifyPhoneNumber(currentUser.phoneNumber, verifier);
  };

  const confirmPhoneReauthentication = async (verificationId: string, code: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Please sign in again before deleting your account.');
    await reauthenticateWithCredential(
      currentUser,
      PhoneAuthProvider.credential(verificationId, code.trim())
    );
    await refreshToken();
  };

  const isVerified = Boolean(user?.emailVerified || user?.phoneNumber);
  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        token,
        isVerified,
        isAdmin,
        googleSignInError,
        googleSignInRedirectCompleted,
        clearGoogleSignInError: () => setGoogleSignInError(null),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendVerificationEmail,
        sendPasswordReset,
        setupPhoneRecaptcha,
        sendPhoneOtp,
        verifyPhoneOtp,
        signOut,
        updateProfile,
        reauthenticateWithPassword,
        reauthenticateWithGoogle,
        sendPhoneReauthenticationCode,
        confirmPhoneReauthentication,
        refreshToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
