import { NextResponse } from 'next/server';
import { states } from '@/lib/data';
import { normalizeNewsItems, parseRssNews, type NewsItem } from '@/lib/news-feed';

const CACHE_DURATION_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 7000;
const MAX_FEED_BYTES = 1_000_000;

interface NewsCacheEntry {
  fetchedAt: number;
  items: NewsItem[];
  provider: 'google-news-rss' | 'newsapi';
}

const newsCache = new Map<string, NewsCacheEntry>();

async function readTextLimited(response: Response): Promise<string> {
  const declaredLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_FEED_BYTES) {
    throw new Error('RSS provider response exceeded the size limit.');
  }
  if (!response.body) throw new Error('RSS provider returned an empty response.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      if (bytesRead > MAX_FEED_BYTES) {
        await reader.cancel();
        throw new Error('RSS provider response exceeded the size limit.');
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

function jsonResponse(
  body: { items: NewsItem[]; fetchedAt: string; stale: boolean; provider: string },
  stale: boolean
) {
  return NextResponse.json(body, {
    headers: {
      'Cache-Control': 'public, max-age=600, stale-while-revalidate=3600',
      'X-News-Stale': String(stale),
    },
  });
}

async function fetchRssNews(stateName?: string): Promise<NewsItem[]> {
  const query = stateName ? `India election ${stateName}` : 'India election';
  const url = new URL('https://news.google.com/rss/search');
  url.searchParams.set('q', query);
  url.searchParams.set('hl', 'en-IN');
  url.searchParams.set('gl', 'IN');
  url.searchParams.set('ceid', 'IN:en');
  const response = await fetch(url, {
    headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`RSS provider returned status ${response.status}.`);
  const xml = await readTextLimited(response);
  return parseRssNews(xml);
}

async function fetchNewsApi(stateName: string | undefined, apiKey: string): Promise<NewsItem[]> {
  const url = new URL('https://newsapi.org/v2/everything');
  url.searchParams.set('q', stateName ? `India election ${stateName}` : 'India election');
  url.searchParams.set('language', 'en');
  url.searchParams.set('sortBy', 'publishedAt');
  url.searchParams.set('pageSize', '15');
  const response = await fetch(url, {
    headers: { 'X-Api-Key': apiKey, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`News API provider returned status ${response.status}.`);
  const body: unknown = await response.json();
  const result = body && typeof body === 'object' ? body as Record<string, unknown> : null;
  if (!Array.isArray(result?.articles)) throw new Error('News API provider returned an invalid response.');
  return normalizeNewsItems(result.articles);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const stateId = url.searchParams.get('state')?.trim().toUpperCase() ?? '';
  const selectedState = stateId ? states.find((state) => state.id === stateId) : undefined;
  if (stateId && !selectedState) {
    return NextResponse.json({ error: 'Choose a valid state or Union Territory.' }, { status: 400 });
  }

  const key = stateId || 'IN';
  const cached = newsCache.get(key);
  const now = Date.now();
  if (cached && now - cached.fetchedAt < CACHE_DURATION_MS) {
    return jsonResponse({
      items: cached.items,
      fetchedAt: new Date(cached.fetchedAt).toISOString(),
      stale: false,
      provider: cached.provider,
    }, false);
  }

  const apiKey = process.env.NEWS_API_KEY;
  const provider: NewsCacheEntry['provider'] = apiKey ? 'newsapi' : 'google-news-rss';
  try {
    const items = apiKey
      ? await fetchNewsApi(selectedState?.name, apiKey)
      : await fetchRssNews(selectedState?.name);
    const entry: NewsCacheEntry = { items, fetchedAt: now, provider };
    newsCache.set(key, entry);
    return jsonResponse({
      items,
      fetchedAt: new Date(entry.fetchedAt).toISOString(),
      stale: false,
      provider,
    }, false);
  } catch (error) {
    console.error('Election news feed refresh failed:', error instanceof Error ? error.name : 'unknown-error');
    if (cached) {
      return jsonResponse({
        items: cached.items,
        fetchedAt: new Date(cached.fetchedAt).toISOString(),
        stale: true,
        provider: cached.provider,
      }, true);
    }
    return NextResponse.json(
      { code: 'NEWS_FEED_UNAVAILABLE', error: 'Headlines are temporarily unavailable. Please try again later.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
