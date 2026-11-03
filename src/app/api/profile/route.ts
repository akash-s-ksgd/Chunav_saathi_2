import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth-server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { parseProfileUpdate } from '@/lib/profile-validation';
import { states } from '@/lib/data';
import type { UserProfile } from '@/types';

const epicPattern = /^[A-Z]{3}[0-9]{7}$/;

function validEpic(value: unknown): value is string {
  return typeof value === 'string' && epicPattern.test(value);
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

function publicProfile(value: object, fallback: UserProfile): UserProfile {
  const data = value as Record<string, unknown>;
  const stateId = typeof data.stateId === 'string' && states.some((state) => state.id === data.stateId)
    ? data.stateId
    : null;
  const epicNumber = validEpic(data.epicNumber)
    ? `${data.epicNumber.slice(0, 3)}*******`
    : null;
  const checklist = data.onboardingChecklist && typeof data.onboardingChecklist === 'object'
    ? data.onboardingChecklist as Record<string, unknown>
    : {};

  return {
    uid: fallback.uid,
    email: fallback.email,
    displayName: typeof data.displayName === 'string' ? data.displayName : fallback.displayName,
    stateId,
    constituency: typeof data.constituency === 'string' ? data.constituency : null,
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
    const profile = await getAdminFirestore().runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentRef);
      if (!snapshot.exists) {
        transaction.create(documentRef, fallback);
        return fallback;
      }
      return publicProfile(snapshot.data() ?? {}, fallback);
    });
    return json({ profile });
  } catch (error) {
    console.error('Failed to load user profile:', error);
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

  try {
    const now = new Date().toISOString();
    const fallback = defaultProfile(auth.user.uid, auth.user.email, auth.user.displayName, auth.user.role, auth.user.emailVerified || auth.user.phoneVerified, now);
    const documentRef = getAdminFirestore().collection('users').doc(auth.user.uid);
    const profile = await getAdminFirestore().runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentRef);
      const existing = snapshot.data() ?? fallback;
      const priorProfile = publicProfile(existing, fallback);
      const rawEpic = validEpic(existing.epicNumber) ? existing.epicNumber : null;
      const epicNumber = parsed.data.epicNumber !== undefined ? parsed.data.epicNumber : rawEpic;
      const stateId = parsed.data.stateId !== undefined ? parsed.data.stateId : priorProfile.stateId;
      const constituency = parsed.data.constituency !== undefined ? parsed.data.constituency : priorProfile.constituency;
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
        onboardingComplete: Boolean((auth.user.emailVerified || auth.user.phoneVerified) && stateId && constituency && epicNumber),
        onboardingChecklist: {
          ...priorProfile.onboardingChecklist,
          emailVerified: auth.user.emailVerified || auth.user.phoneVerified,
          stateSet: Boolean(stateId),
          mapExplored: priorProfile.onboardingChecklist.mapExplored || parsed.data.mapExplored === true,
          assistantUsed: priorProfile.onboardingChecklist.assistantUsed || parsed.data.assistantUsed === true,
        },
      };
      transaction.set(documentRef, updated);
      return publicProfile(updated, fallback);
    });
    return json({ profile });
  } catch (error) {
    console.error('Failed to update user profile:', error);
    return json({ error: 'Your profile could not be saved. Please try again.' }, 500);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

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
    await firestore.collection('users').doc(auth.user.uid).delete();
    return json({ deletedComplaints });
  } catch (error) {
    console.error('Failed to delete user data:', error);
    return json({ error: 'Your stored profile and complaints could not be fully deleted. Please contact support or try again.' }, 500);
  }
}
