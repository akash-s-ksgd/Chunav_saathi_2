import { XMLParser, XMLValidator } from 'fast-xml-parser';

export interface NewsItem {
  title: string;
  sourceName: string;
  publishedAt: string;
  link: string;
}

const parser = new XMLParser({
  attributeNamePrefix: '@_',
  ignoreAttributes: false,
  parseTagValue: false,
  processEntities: true,
  trimValues: true,
});

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  const record = asRecord(value);
  return typeof record?.['#text'] === 'string' ? record['#text'].trim() : '';
}

function sourceFromLink(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function normalizeNewsItems(items: unknown[]): NewsItem[] {
  const unique = new Map<string, NewsItem>();
  for (const value of items) {
    const item = asRecord(value);
    if (!item) continue;
    const title = asText(item.title);
    const link = asText(item.link ?? item.url);
    const publishedValue = asText(item.publishedAt ?? item.pubDate);
    const sourceRecord = asRecord(item.source);
    const sourceName = asText(item.sourceName ?? sourceRecord?.name ?? item.source)
      || sourceFromLink(link);
    const timestamp = Date.parse(publishedValue);
    if (!title || !sourceName || !Number.isFinite(timestamp)) continue;
    let parsedLink: URL;
    try {
      parsedLink = new URL(link);
    } catch {
      continue;
    }
    if (parsedLink.protocol !== 'http:' && parsedLink.protocol !== 'https:') continue;

    const normalizedTitle = title.toLocaleLowerCase('en-IN');
    const newsItem: NewsItem = {
      title,
      sourceName,
      publishedAt: new Date(timestamp).toISOString(),
      link: parsedLink.toString(),
    };
    const existing = unique.get(normalizedTitle);
    if (!existing || Date.parse(newsItem.publishedAt) > Date.parse(existing.publishedAt)) {
      unique.set(normalizedTitle, newsItem);
    }
  }

  return [...unique.values()]
    .sort((left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt))
    .slice(0, 15);
}

export function parseRssNews(xml: string): NewsItem[] {
  const validation = XMLValidator.validate(xml);
  if (validation !== true) throw new Error('The news feed contained invalid XML.');

  const parsed = asRecord(parser.parse(xml));
  const rss = asRecord(parsed?.rss);
  const channel = asRecord(rss?.channel);
  if (!channel) throw new Error('The news feed did not contain an RSS channel.');

  const rawItems = channel.item;
  const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];
  return normalizeNewsItems(items.map((value) => {
    const item = asRecord(value);
    if (!item) return null;
    return {
      title: item.title,
      sourceName: asText(item.source),
      publishedAt: item.pubDate,
      link: item.link,
    };
  }));
}
