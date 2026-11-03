import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    {
      code: 'NEWS_PROVIDER_UNAVAILABLE',
      error: 'No verified news provider is configured. ChunavSaathi does not display fabricated headlines.',
    },
    { status: 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
