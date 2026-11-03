/* ──────────────────────────────────────────────────────────────
 * Firebase Admin SDK (Server-Side Only)
 * Uses modular imports from firebase-admin v12+/v14+.
 * ────────────────────────────────────────────────────────────── */

import { initializeApp, getApps, getApp, cert, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

export function isAdminFirebaseConfigured(): boolean {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const hasServiceAccount = Boolean(
    projectId && process.env.FIREBASE_ADMIN_CLIENT_EMAIL && process.env.FIREBASE_ADMIN_PRIVATE_KEY
  );
  const hasApplicationCredentials = Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS
    || process.env.K_SERVICE
    || process.env.GOOGLE_CLOUD_PROJECT
    || process.env.GCP_PROJECT
    || process.env.FIRESTORE_EMULATOR_HOST
  );
  return hasServiceAccount || hasApplicationCredentials;
}

function getAdminApp(): App {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getApp();
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

  if (privateKey) {
    // Handle escaped newlines from environment strings
    privateKey = privateKey.replace(/\\n/g, '\n');
  }

  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  // Fallback for GCP/Firebase environments or local development
  if (projectId) {
    return initializeApp({
      projectId,
    });
  }

  // Fallback for build time / mock offline environment
  return initializeApp({
    projectId: 'demo-chunav-saathi',
  });
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminFirestore(): Firestore {
  return getFirestore(getAdminApp());
}
