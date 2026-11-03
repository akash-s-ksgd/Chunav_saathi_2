import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth-server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { parseComplaintInput } from '@/lib/complaint-validation';
import type { Complaint, ComplaintStatus } from '@/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const snapshot = await getAdminFirestore()
      .collection('complaints')
      .where('userId', '==', auth.user.uid)
      .limit(100)
      .get();
    const complaints = snapshot.docs
      .map((document) => {
        const data = document.data();
        return {
          id: document.id,
          category: data.category,
          stateId: data.stateId,
          district: data.district,
          description: data.description,
          status: data.status,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          isSample: data.isSample === true,
        };
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    return NextResponse.json({ complaints, limited: snapshot.size === 100 });
  } catch (error) {
    console.error('Failed to load owner complaints:', error);
    return NextResponse.json({ error: 'Your complaints are temporarily unavailable. Please try again.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 12_000) {
    return NextResponse.json({ error: 'The complaint request is too large.' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'The request must contain valid JSON.' }, { status: 400 });
  }

  if (!isRecord(body) || typeof body.idempotencyKey !== 'string'
    || !/^[A-Za-z0-9_-]{16,128}$/.test(body.idempotencyKey)) {
    return NextResponse.json({ error: 'A valid submission key is required. Please reload and try again.' }, { status: 400 });
  }
  const parsed = parseComplaintInput({
    category: body.category,
    stateId: body.stateId,
    district: body.district,
    description: body.description,
  });
  if (parsed.error !== null) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const now = new Date().toISOString();
  const documentId = createHash('sha256')
    .update(`${auth.user.uid}:${body.idempotencyKey}`)
    .digest('hex');
  const documentRef = getAdminFirestore().collection('complaints').doc(documentId);

  try {
    const result = await getAdminFirestore().runTransaction(async (transaction) => {
      const existing = await transaction.get(documentRef);
      if (existing.exists) {
        return { complaint: { id: existing.id, ...existing.data() } as Complaint, created: false };
      }

      const complaint: Complaint = {
        id: documentId,
        userId: auth.user.uid,
        ...parsed.data,
        status: 'pending' satisfies ComplaintStatus,
        createdAt: now,
        updatedAt: now,
        isSample: false,
        idempotencyKey: body.idempotencyKey as string,
      };
      transaction.create(documentRef, complaint);
      return { complaint, created: true };
    });

    return NextResponse.json(
      { complaint: result.complaint, created: result.created },
      { status: result.created ? 201 : 200 }
    );
  } catch (error) {
    console.error('Failed to create owner complaint:', error);
    return NextResponse.json({ error: 'Your complaint could not be saved. Please try again.' }, { status: 500 });
  }
}
