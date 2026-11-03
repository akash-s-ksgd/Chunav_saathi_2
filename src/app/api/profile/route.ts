import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth-server';
import { getAdminAuth, getAdminFirestore } from '@/lib/firebase-admin';
import { isValidEpic, maskEpic } from '@/lib/epic-validation';
import { parseProfileUpdate } from '@/lib/profile-validation';
import { states } from '@/lib/data';
import type { UserProfile } from '@/types';

function errorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return 'unknown';
}

function defaultProfile(uid: string, email: string | null, displayName: string | null, role: UserProfile['role'], verified: boolean, now: string): UserProfile {
  return {
    uid,
    email,
    displayName,
    stateId: null,
    constituency: null,
    language: 'en',
    epicNumber: null,
    role,
    createdAt: now,
    updatedAt: now,
    onboardingComplete: false,
    onboardingChecklist: {
      emailVerified: verified,
      stateSet: false,
      mapExplored: false,
      assistantUsed: false,
    },
  };
}

function publicProfile(value: object, fallback: UserProfile, revealEpic = false): UserProfile {
  const data = value as Record<string, unknown>;
  const stateId = typeof data.stateId === 'string' && states.some((state) => state.id === data.stateId)
    ? data.stateId
    : null;
  const constituency = stateId && typeof data.constituency === 'string' ? data.constituency : null;
  const epicNumber = isValidEpic(data.epicNumber)
    ? revealEpic ? data.epicNumber : maskEpic(data.epicNumber)
    : null;
  const checklist = data.onboardingChecklist && typeof data.onboardingChecklist === 'object'
    ? data.onboardingChecklist as Record<string, unknown>
    : {};

  return {
    uid: fallback.uid,
    email: fallback.email,
    displayName: data.displayName === null || typeof data.displayName === 'string'
      ? data.displayName
      : fallback.displayName,
    stateId,
    constituency,
    language: data.language === 'hi' || data.language === 'kn' ? data.language : 'en',
    epicNumber,
    role: fallback.role,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : fallback.createdAt,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : fallback.updatedAt,
    onboardingComplete: data.onboardingComplete === true,
    onboardingChecklist: {
      emailVerified: fallback.onboardingChecklist.emailVerified,
      stateSet: Boolean(stateId),
      mapExplored: checklist.mapExplored === true,
      assistantUsed: checklist.assistantUsed === true,
    },
  };
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const now = new Date().toISOString();
    const fallback = defaultProfile(auth.user.uid, auth.user.email, auth.user.displayName, auth.user.role, auth.user.emailVerified || auth.user.phoneVerified, now);
    const documentRef = getAdminFirestore().collection('users').doc(auth.user.uid);
    const revealEpic = new URL(request.url).searchParams.get('revealEpic') === 'true';
    const profile = await getAdminFirestore().runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentRef);
      if (!snapshot.exists) {
        transaction.create(documentRef, fallback);
        return fallback;
      }
      return publicProfile(snapshot.data() ?? {}, fallback, revealEpic);
    });
    return json({ profile });
  } catch (error) {
    console.error('[Profile API] Failed to load profile:', errorCode(error));
    return json({ error: 'Your profile is temporarily unavailable. Please try again.' }, 500);
  }
}

export async function PUT(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 8_000) {
    return json({ error: 'The profile request is too large.' }, 413);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'The request must contain valid JSON.' }, 400);
  }
  const parsed = parseProfileUpdate(body);
  if (parsed.error !== null) return json({ error: parsed.error }, 400);

  const idempotencyKey = request.headers.get('idempotency-key');
  if (!idempotencyKey || !/^[A-Za-z0-9_-]{16,128}$/.test(idempotencyKey)) {
    return json({ error: 'The profile request is missing a valid request key. Please submit again.' }, 400);
  }

  try {
    const now = new Date().toISOString();
    const fallback = defaultProfile(auth.user.uid, auth.user.email, auth.user.displayName, auth.user.role, auth.user.emailVerified || auth.user.phoneVerified, now);
    const firestore = getAdminFirestore();
    const documentRef = firestore.collection('users').doc(auth.user.uid);
    const requestHash = createHash('sha256').update(JSON.stringify(parsed.data)).digest('hex');
    const requestId = createHash('sha256').update(`${auth.user.uid}:${idempotencyKey}`).digest('hex');
    const idempotencyRef = firestore.collection('profile_idempotency').doc(requestId);
    const result = await firestore.runTransaction(async (transaction) => {
      const priorRequest = await transaction.get(idempotencyRef);
      const snapshot = await transaction.get(documentRef);
      if (priorRequest.exists) {
        const prior = priorRequest.data();
        if (prior?.requestHash !== requestHash) return { profile: null, conflict: true };
        return {
          profile: publicProfile(snapshot.data() ?? fallback, fallback),
          conflict: false,
        };
      }

      const existing = snapshot.data() ?? fallback;
      const priorProfile = publicProfile(existing, fallback);
      const rawEpic = isValidEpic(existing.epicNumber) ? existing.epicNumber : null;
      const epicNumber = parsed.data.epicNumber !== undefined ? parsed.data.epicNumber : rawEpic;
      const stateId = parsed.data.stateId !== undefined ? parsed.data.stateId : priorProfile.stateId;
      const stateChanged = parsed.data.stateId !== undefined && parsed.data.stateId !== priorProfile.stateId;
      const constituency = !stateId
        ? null
        : parsed.data.constituency !== undefined
          ? parsed.data.constituency
          : stateChanged ? null : priorProfile.constituency;
      const updated: UserProfile = {
        ...priorProfile,
        ...parsed.data,
        uid: auth.user.uid,
        email: auth.user.email,
        role: auth.user.role,
        stateId,
        constituency,
        epicNumber,
        createdAt: typeof existing.createdAt === 'string' ? existing.createdAt : now,
        updatedAt: now,
        onboardingComplete: Boolean((auth.user.emailVerified || auth.user.phoneVerified) && stateId && constituency),
        onboardingChecklist: {
          ...priorProfile.onboardingChecklist,
          emailVerified: auth.user.emailVerified || auth.user.phoneVerified,
          stateSet: Boolean(stateId),
          mapExplored: priorProfile.onboardingChecklist.mapExplored || parsed.data.mapExplored === true,
          assistantUsed: priorProfile.onboardingChecklist.assistantUsed || parsed.data.assistantUsed === true,
        },
      };
      transaction.set(documentRef, updated);
      transaction.create(idempotencyRef, {
        uid: auth.user.uid,
        requestHash,
        createdAt: now,
      });
      return { profile: publicProfile(updated, fallback), conflict: false };
    });
    if (result.conflict || !result.profile) {
      return json({ error: 'This request key was already used for different profile details. Please submit again.' }, 409);
    }
    return json({ profile: result.profile });
  } catch (error) {
    console.error('[Profile API] Failed to update profile:', errorCode(error));
    return json({ error: 'Your profile could not be saved. Please try again.' }, 500);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  const authAgeSeconds = Math.floor(Date.now() / 1000) - auth.user.authTime;
  if (authAgeSeconds < 0 || authAgeSeconds > 300) {
    return json({
      error: 'For your security, confirm your sign-in again before deleting your account.',
      code: 'RECENT_LOGIN_REQUIRED',
    }, 401);
  }

  try {
    const firestore = getAdminFirestore();
    const complaints = firestore.collection('complaints');
    let deletedComplaints = 0;
    while (true) {
      const snapshot = await complaints.where('userId', '==', auth.user.uid).limit(400).get();
      if (snapshot.empty) break;
      const batch = firestore.batch();
      for (const document of snapshot.docs) batch.delete(document.ref);
      await batch.commit();
      deletedComplaints += snapshot.size;
      if (snapshot.size < 400) break;
    }
    const auditEntries = firestore.collection('complaint_audit');
    while (true) {
      const snapshot = await auditEntries.where('userId', '==', auth.user.uid).limit(400).get();
      if (snapshot.empty) break;
      const batch = firestore.batch();
      for (const document of snapshot.docs) batch.delete(document.ref);
      await batch.commit();
      if (snapshot.size < 400) break;
    }
    const profileRequests = firestore.collection('profile_idempotency');
    while (true) {
      const snapshot = await profileRequests.where('uid', '==', auth.user.uid).limit(400).get();
      if (snapshot.empty) break;
      const batch = firestore.batch();
      for (const document of snapshot.docs) batch.delete(document.ref);
      await batch.commit();
      if (snapshot.size < 400) break;
    }
    await firestore.collection('users').doc(auth.user.uid).delete();
    await getAdminAuth().deleteUser(auth.user.uid);
    return json({ deletedComplaints });
  } catch (error) {
    console.error('[Profile API] Failed to delete account data:', errorCode(error));
    return json({ error: 'Your stored profile and complaints could not be fully deleted. Please contact support or try again.' }, 500);
  }
}
