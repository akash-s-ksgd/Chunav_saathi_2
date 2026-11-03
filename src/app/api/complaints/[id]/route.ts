import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth-server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { complaintCategories, parseComplaintInput } from '@/lib/complaint-validation';
import { states } from '@/lib/data';
import type { Complaint, ComplaintCategory, ComplaintStatus } from '@/types';

const statuses: ComplaintStatus[] = ['pending', 'in-review', 'resolved', 'rejected'];

function isComplaintId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(id);
}

function deserializeComplaint(id: string, value: FirebaseFirestore.DocumentData): Complaint | null {
  if (typeof value.userId !== 'string'
    || typeof value.category !== 'string'
    || !complaintCategories.includes(value.category as ComplaintCategory)
    || typeof value.stateId !== 'string'
    || !states.some((state) => state.id === value.stateId)
    || typeof value.district !== 'string'
    || typeof value.description !== 'string'
    || typeof value.status !== 'string'
    || !statuses.includes(value.status as ComplaintStatus)
    || typeof value.createdAt !== 'string'
    || typeof value.updatedAt !== 'string'
    || typeof value.idempotencyKey !== 'string') {
    return null;
  }
  return {
    id,
    userId: value.userId,
    category: value.category as ComplaintCategory,
    stateId: value.stateId,
    district: value.district,
    description: value.description,
    status: value.status as ComplaintStatus,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    isSample: value.isSample === true,
    idempotencyKey: value.idempotencyKey,
  };
}

function requestError(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  if (!isComplaintId(id)) return requestError('Complaint not found.', 404);

  try {
    const snapshot = await getAdminFirestore().collection('complaints').doc(id).get();
    const complaint = snapshot.exists ? deserializeComplaint(id, snapshot.data()!) : null;
    if (!complaint || complaint.userId !== auth.user.uid) return requestError('Complaint not found.', 404);
    return NextResponse.json({ complaint }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Failed to load owner complaint:', error);
    return requestError('This complaint is temporarily unavailable. Please try again.', 500);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  if (!isComplaintId(id)) return requestError('Complaint not found.', 404);

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 12_000) {
    return requestError('The complaint request is too large.', 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return requestError('The request must contain valid JSON.', 400);
  }
  const parsed = parseComplaintInput(body);
  if (parsed.error !== null) return requestError(parsed.error, 400);

  try {
    const firestore = getAdminFirestore();
    const documentRef = firestore.collection('complaints').doc(id);
    const result = await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentRef);
      if (!snapshot.exists) return { kind: 'not-found' as const };
      const complaint = deserializeComplaint(id, snapshot.data()!);
      if (!complaint || complaint.userId !== auth.user.uid) return { kind: 'not-found' as const };
      if (complaint.status !== 'pending') return { kind: 'locked' as const };
      const updated: Complaint = { ...complaint, ...parsed.data, updatedAt: new Date().toISOString() };
      transaction.update(documentRef, { ...parsed.data, updatedAt: updated.updatedAt });
      return { kind: 'updated' as const, complaint: updated };
    });

    if (result.kind === 'not-found') return requestError('Complaint not found.', 404);
    if (result.kind === 'locked') return requestError('This complaint can no longer be edited because it is not pending.', 409);
    return NextResponse.json({ complaint: result.complaint }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Failed to update owner complaint:', error);
    return requestError('Your complaint could not be updated. Please try again.', 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  if (!isComplaintId(id)) return requestError('Complaint not found.', 404);

  try {
    const firestore = getAdminFirestore();
    const documentRef = firestore.collection('complaints').doc(id);
    const result = await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentRef);
      if (!snapshot.exists) return 'not-found' as const;
      const complaint = deserializeComplaint(id, snapshot.data()!);
      if (!complaint || complaint.userId !== auth.user.uid) return 'not-found' as const;
      if (complaint.status !== 'pending') return 'locked' as const;
      transaction.delete(documentRef);
      return 'deleted' as const;
    });

    if (result === 'not-found') return requestError('Complaint not found.', 404);
    if (result === 'locked') return requestError('This complaint can no longer be deleted because it is not pending.', 409);
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Failed to delete owner complaint:', error);
    return requestError('Your complaint could not be deleted. Please try again.', 500);
  }
}
