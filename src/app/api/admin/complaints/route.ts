import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { states, elections, parties } from '@/lib/data';
import { complaintCategories } from '@/lib/complaint-validation';
import type { ComplaintStatus } from '@/types';

const statuses: ComplaintStatus[] = ['pending', 'in-review', 'resolved', 'rejected'];

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const params = new URL(request.url).searchParams;
  const status = params.get('status') ?? '';
  const category = params.get('category') ?? '';
  const stateId = params.get('state') ?? '';
  const query = params.get('q')?.trim() ?? '';
  if ((status && !statuses.includes(status as ComplaintStatus))
    || (category && !complaintCategories.includes(category as typeof complaintCategories[number]))
    || (stateId && !states.some((state) => state.id === stateId))
    || query.length > 100) {
    return NextResponse.json({ error: 'One or more admin filters are invalid.' }, { status: 400 });
  }

  try {
    const firestore = getAdminFirestore();
    const [snapshot, auditSnapshot, boothSnapshot] = await Promise.all([
      firestore.collection('complaints').limit(500).get(),
      firestore.collection('complaint_audit').orderBy('changedAt', 'desc').limit(100).get(),
      firestore.collection('booths').where('isSample', '==', true).limit(500).get(),
    ]);

    const allRecords = snapshot.docs.map((document) => {
      const data = document.data();
      return {
        id: document.id,
        category: typeof data.category === 'string' ? data.category : 'other',
        stateId: typeof data.stateId === 'string' ? data.stateId : '',
        district: typeof data.district === 'string' ? data.district : '',
        description: typeof data.description === 'string' ? data.description : '',
        status: typeof data.status === 'string' ? data.status : 'pending',
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : '',
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
        isSample: data.isSample === true,
      };
    });
    const complaints = allRecords
      .filter((record) => statuses.includes(record.status as ComplaintStatus))
      .filter((record) => complaintCategories.includes(record.category as typeof complaintCategories[number]))
      .filter((record) => (!status || record.status === status)
        && (!category || record.category === category)
        && (!stateId || record.stateId === stateId)
        && (!query || `${record.id} ${record.district} ${record.stateId} ${record.description}`.toLowerCase().includes(query.toLowerCase())))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const auditLog = auditSnapshot.docs.map((document) => {
      const data = document.data();
      return {
        id: document.id,
        complaintId: typeof data.complaintId === 'string' ? data.complaintId : '',
        previousStatus: typeof data.previousStatus === 'string' ? data.previousStatus : '',
        status: typeof data.status === 'string' ? data.status : '',
        actor: typeof data.adminUid === 'string' ? data.adminUid : '',
        changedAt: typeof data.changedAt === 'string' ? data.changedAt : '',
      };
    }).filter((entry) => entry.complaintId && entry.changedAt);

    const latestUpdate = allRecords.map((record) => record.updatedAt).filter(Boolean).sort().at(-1) ?? null;
    return NextResponse.json({
      complaints,
      matchedCount: complaints.length,
      limited: snapshot.size === 500,
      freshness: {
        bundledReferenceData: {
          states: states.length,
          parties: parties.length,
          elections: elections.length,
          lastUpdated: 'Source update dates are not recorded in the bundled reference data.',
        },
        sampleData: {
          complaints: allRecords.filter((record) => record.isSample).length,
          booths: boothSnapshot.size,
          scanLimited: snapshot.size === 500 || boothSnapshot.size === 500,
        },
        latestComplaintUpdate: latestUpdate,
      },
      auditLog,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Failed to load admin complaint dashboard:', error);
    return NextResponse.json({ error: 'The admin dashboard is temporarily unavailable. Please try again.' }, { status: 500 });
  }
}
