import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth-server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { states } from '@/lib/data';
import type { ComplaintCategory, ComplaintStatus } from '@/types';

const statuses: ComplaintStatus[] = ['pending', 'in-review', 'resolved', 'rejected'];
const categories: ComplaintCategory[] = [
  'booth-issue',
  'voter-id',
  'intimidation',
  'misinformation',
  'accessibility',
  'other',
];

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function timestampToIso(value: unknown): string {
  if (typeof value === 'string') {
    return Number.isNaN(Date.parse(value)) ? '' : value;
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  return '';
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  const search = new URL(request.url).searchParams;
  const status = search.get('status') ?? '';
  const category = search.get('category') ?? '';
  const stateId = search.get('state') ?? '';
  const from = search.get('from') ?? '';
  const to = search.get('to') ?? '';

  if ((status && !statuses.includes(status as ComplaintStatus))
    || (category && !categories.includes(category as ComplaintCategory))
    || (stateId && !states.some((state) => state.id === stateId))
    || (from && !isDate(from))
    || (to && !isDate(to))
    || (from && to && from > to)) {
    return NextResponse.json({ error: 'One or more analytics filters are invalid.' }, { status: 400 });
  }

  try {
    const snapshot = await getAdminFirestore()
      .collection('complaints')
      .where('userId', '==', auth.user.uid)
      .limit(500)
      .get();

    const complaints = snapshot.docs
      .map((document) => {
        const data = document.data();
        return {
          id: document.id,
          category: data.category,
          stateId: typeof data.stateId === 'string' ? data.stateId : '',
          status: data.status,
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .filter((complaint) => {
        const date = complaint.createdAt.slice(0, 10);
        return statuses.includes(complaint.status)
          && categories.includes(complaint.category)
          && Boolean(complaint.createdAt)
          && (!status || complaint.status === status)
          && (!category || complaint.category === category)
          && (!stateId || complaint.stateId === stateId)
          && (!from || date >= from)
          && (!to || date <= to);
      });

    const byStatus = Object.fromEntries(statuses.map((item) => [
      item,
      complaints.filter((complaint) => complaint.status === item).length,
    ])) as Record<ComplaintStatus, number>;

    return NextResponse.json({
      count: complaints.length,
      limited: snapshot.size === 500,
      byStatus,
      complaints,
    });
  } catch (error) {
    console.error('Failed to load complaint analytics:', error);
    return NextResponse.json(
      { error: 'Analytics are temporarily unavailable. Please try again.' },
      { status: 500 }
    );
  }
}
