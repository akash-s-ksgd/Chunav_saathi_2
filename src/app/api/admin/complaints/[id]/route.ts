import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import type { ComplaintStatus } from '@/types';

const statuses: ComplaintStatus[] = ['pending', 'in-review', 'resolved', 'rejected'];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    return NextResponse.json({ error: 'Complaint not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'The request must contain valid JSON.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || Object.keys(body).length !== 1 || !('status' in body)
    || typeof body.status !== 'string' || !statuses.includes(body.status as ComplaintStatus)) {
    return NextResponse.json({ error: 'Choose a valid complaint status.' }, { status: 400 });
  }

  try {
    const firestore = getAdminFirestore();
    const complaintRef = firestore.collection('complaints').doc(id);
    const auditRef = firestore.collection('complaint_audit').doc();
    const changedAt = new Date().toISOString();
    const result = await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(complaintRef);
      if (!snapshot.exists) return { kind: 'not-found' as const };
      const data = snapshot.data() ?? {};
      if (typeof data.userId !== 'string'
        || typeof data.status !== 'string'
        || !statuses.includes(data.status as ComplaintStatus)) {
        return { kind: 'invalid' as const };
      }
      if (data.status === body.status) return { kind: 'unchanged' as const, status: data.status };
      transaction.update(complaintRef, {
        status: body.status,
        updatedAt: changedAt,
        statusChangedAt: changedAt,
        statusChangedBy: auth.user.uid,
      });
      transaction.create(auditRef, {
        complaintId: id,
        userId: data.userId,
        previousStatus: data.status,
        status: body.status,
        adminUid: auth.user.uid,
        changedAt,
      });
      return { kind: 'updated' as const, status: body.status, previousStatus: data.status };
    });

    if (result.kind === 'not-found') return NextResponse.json({ error: 'Complaint not found.' }, { status: 404 });
    if (result.kind === 'invalid') return NextResponse.json({ error: 'This complaint record has an invalid status and cannot be changed.' }, { status: 409 });
    return NextResponse.json({
      ...result,
      changedAt: result.kind === 'updated' ? changedAt : null,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Failed to change complaint status:', error);
    return NextResponse.json({ error: 'The complaint status could not be updated. Please try again.' }, { status: 500 });
  }
}
