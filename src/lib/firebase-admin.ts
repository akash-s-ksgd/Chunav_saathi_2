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

function logAdminInitializationFailure(reason: string): Error {
  console.error(`[Firebase Admin] ${reason}. Check server-side Firebase configuration; credential values were not logged.`);
  return new Error('Firebase Admin could not initialize. Check the server-side Firebase configuration.');
}

function getAdminApp(): App {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getApp();
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID
    || process.env.GOOGLE_CLOUD_PROJECT
    || process.env.GCP_PROJECT
    || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  let privateKey = rawPrivateKey;

  if (privateKey) {
    privateKey = privateKey.replace(/\\n/g, '\n');
  }

  const hasAnyServiceAccountField = Boolean(clientEmail || rawPrivateKey);
  const hasCompleteServiceAccount = Boolean(projectId && clientEmail && privateKey);
  if (hasAnyServiceAccountField && !hasCompleteServiceAccount) {
    throw logAdminInitializationFailure('Service-account credentials are incomplete');
  }

  const hasApplicationCredentials = Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS
    || process.env.K_SERVICE
    || process.env.GOOGLE_CLOUD_PROJECT
    || process.env.GCP_PROJECT
    || process.env.FIRESTORE_EMULATOR_HOST
  );
  if (!hasCompleteServiceAccount && !hasApplicationCredentials) {
    throw logAdminInitializationFailure('No service-account or application-default credentials are configured');
  }

  try {
    if (projectId && clientEmail && privateKey) {
      return initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      });
    }
    return initializeApp(projectId ? { projectId } : {});
  } catch {
    throw logAdminInitializationFailure('SDK app initialization failed');
  }
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminFirestore(): Firestore {
  return getFirestore(getAdminApp());
}
