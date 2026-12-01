import { NextResponse } from 'next/server';
import { FALLBACK_HEADLINES } from '@/lib/revamp/data';

export const dynamic = 'force-dynamic';

export interface NewsItem {
  title: string;
  sourceName: string;
  publishedAt: string;
  link: string;
}

const CACHE_DURATION_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 7000;

let cache: { fetchedAt: number; items: NewsItem[] } | null = null;

/* Minimal regex RSS extraction — Google News RSS is a stable, flat feed. */
function parseGoogleNewsRss(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemBlocks = xml.split('<item>').slice(1);
  for (const block of itemBlocks) {
    const title =
      block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1]?.trim() ?? '';
    const link = block.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/)?.[1]?.trim() ?? '';
    const pubDate =
      block.match(/<pubDate>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/pubDate>/)?.[1]?.trim() ?? '';
    const sourceName =
      block.match(/<source[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/source>/)?.[1]?.trim() ||
      'Google News';
    const timestamp = Date.parse(pubDate);
    if (!title || !link || !Number.isFinite(timestamp)) continue;
    // Google News titles append " - Source"; strip it for cleanliness.
    const cleanTitle = title.replace(/ - [^-]+$/, '').trim() || title;
    items.push({
      title: cleanTitle,
      sourceName,
      publishedAt: new Date(timestamp).toISOString(),
      link,
    });
    if (items.length >= 12) break;
  }
  return items;
}

export async function GET() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_DURATION_MS) {
    return NextResponse.json({
      items: cache.items,
      fetchedAt: new Date(cache.fetchedAt).toISOString(),
      stale: false,
    });
  }

  try {
    const url = new URL('https://news.google.com/rss/search');
    url.searchParams.set('q', 'India election');
    url.searchParams.set('hl', 'en-IN');
    url.searchParams.set('gl', 'IN');
    url.searchParams.set('ceid', 'IN:en');

    const response = await fetch(url, {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`RSS status ${response.status}`);
    const xml = await response.text();
    const items = parseGoogleNewsRss(xml);
    if (items.length === 0) throw new Error('Empty feed');

    cache = { fetchedAt: Date.now(), items };
    return NextResponse.json({
      items,
      fetchedAt: new Date(cache.fetchedAt).toISOString(),
      stale: false,
    });
  } catch {
    // Graceful fallback so the preview always shows a populated ticker.
    return NextResponse.json({
      items: FALLBACK_HEADLINES,
      fetchedAt: new Date().toISOString(),
      stale: true,
    });
  }
}
