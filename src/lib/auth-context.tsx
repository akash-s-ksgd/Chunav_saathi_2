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
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  getIdToken,
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, googleProvider, db } from '@/lib/firebase-client';
import type { UserProfile } from '@/types';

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
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  refreshToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [token, setToken] = useState<string | null>(null);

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

    try {
      const idToken = await getIdToken(firebaseUser, false);
      setToken(idToken);
      // Set short-lived session cookie for server components/routes
      document.cookie = `cs_token=${encodeURIComponent(idToken)}; path=/; max-age=3600; SameSite=Lax`;

      // Fetch or initialize Firestore profile
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        setProfile(userSnap.data() as UserProfile);
      } else {
        // Create initial profile
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          stateId: null,
          constituency: null,
          language: 'en',
          epicNumber: null,
          role: 'citizen',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          onboardingComplete: false,
          onboardingChecklist: {
            emailVerified: Boolean(firebaseUser.emailVerified),
            stateSet: false,
            mapExplored: false,
            assistantUsed: false,
          },
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile);
      }
    } catch (err) {
      console.error('Error synchronizing user data:', err);
    } finally {
      setUser(firebaseUser);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      syncUserData(firebaseUser);
    });
    return () => unsubscribe();
  }, [syncUserData]);

  // Listen to Firestore profile updates for realtime changes (e.g., admin promotion)
  useEffect(() => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userRef, (snap) => {
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      }
    });
    return () => unsubscribe();
  }, [user]);

  const refreshToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    const newToken = await getIdToken(auth.currentUser, true);
    setToken(newToken);
    document.cookie = `cs_token=${encodeURIComponent(newToken)}; path=/; max-age=3600; SameSite=Lax`;
    return newToken;
  };

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncUserData(result.user);
    } catch (error: unknown) {
      console.error('Google sign-in error:', error);
      throw error;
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

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    const updated = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(userRef, updated, { merge: true });
    setProfile((prev) => (prev ? { ...prev, ...updated } : null));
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
