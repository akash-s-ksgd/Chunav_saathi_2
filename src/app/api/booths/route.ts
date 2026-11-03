import { NextResponse } from 'next/server';
import { getAdminFirestore, isAdminFirebaseConfigured } from '@/lib/firebase-admin';
import { states } from '@/lib/data';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get('q')?.trim() ?? '';
  const stateId = params.get('state') ?? '';
  const accessibility = params.get('accessible') ?? '';
  const requestedLimit = params.get('limit') ?? '50';
  const limit = Number(requestedLimit);

  if (query.length > 100
    || (stateId && !states.some((state) => state.id === stateId))
    || (accessibility && accessibility !== 'true' && accessibility !== 'false')
    || !/^\d+$/.test(requestedLimit)
    || !Number.isInteger(limit)
    || limit < 1
    || limit > 100) {
    return NextResponse.json({ error: 'One or more booth search filters are invalid.' }, { status: 400 });
  }

  if (!isAdminFirebaseConfigured()) {
    return NextResponse.json(
      { error: 'Booth records are unavailable because Firebase Admin is not configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const firestore = getAdminFirestore();
    const collection = firestore.collection('booths');
    const queryRef = stateId ? collection.where('stateId', '==', stateId) : collection;
    const snapshot = await queryRef.limit(500).get();
    const allRecords = snapshot.docs.map((document) => {
      const data = document.data();
      return {
        id: document.id,
        name: typeof data.name === 'string' ? data.name : 'Polling place',
        stateId: typeof data.stateId === 'string' ? data.stateId : '',
        district: typeof data.district === 'string' ? data.district : '',
        address: typeof data.address === 'string' ? data.address : '',
        isAccessible: data.isAccessible === true,
        isSample: data.isSample === true,
      };
    });
    const filtered = allRecords
      .filter((booth) => !accessibility || booth.isAccessible === (accessibility === 'true'))
      .filter((booth) => !query || `${booth.name} ${booth.stateId} ${booth.district} ${booth.address}`.toLowerCase().includes(query.toLowerCase()));
    return NextResponse.json({
      booths: filtered.slice(0, limit),
      count: Math.min(filtered.length, limit),
      limited: snapshot.size === 500 || filtered.length > limit,
      sampleCount: filtered.filter((booth) => booth.isSample).length,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to search booth data:', error);
    return NextResponse.json(
      { error: 'Booth records are unavailable. The sample-data collection may not be configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
