'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, RefreshCw, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NewsItem {
  title: string;
  sourceName: string;
  publishedAt: string;
  link: string;
}

function timeAgo(iso: string) {
  const diff = Date.now() - Date.parse(iso);
  const h = Math.floor(diff / 3600_000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function NewsSection() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/news');
      if (!res.ok) throw new Error('bad status');
      const data = await res.json();
      setItems(data.items ?? []);
      setStale(Boolean(data.stale));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <section id='news' className='bg-pink border-y-2 border-ink py-14 sm:py-20' aria-labelledby='news-heading'>
      <div className='mx-auto max-w-6xl px-4'>
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10'>
          <div>
            <p className='kicker text-ink/85 mb-2 flex items-center gap-2'>
              <Radio size={13} className='animate-pulse' aria-hidden='true' /> Live · Google News
            </p>
            <h2
              id='news-heading'
              className='font-display text-4xl sm:text-5xl md:text-6xl text-cream'
              style={{ textShadow: '4px 4px 0 var(--color-ink)' }}
            >
              WORD ON THE STREET
            </h2>
            <p lang='hi' className='font-display-hi text-xl sm:text-2xl text-yellow mt-1' style={{ textShadow: '2px 2px 0 var(--color-ink)' }}>
              ताज़ा ख़बरें
            </p>
          </div>
          <Button
            onClick={load}
            disabled={loading}
            aria-label='Refresh headlines'
            className='btn-poster bg-cream text-ink rounded-none px-4 h-11 gap-2 text-xs'
          >
            <RefreshCw size={15} strokeWidth={2.5} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
        </div>

        <div className='scrollbox max-h-96 overflow-y-auto border-2 border-ink bg-cream shadow-[6px_6px_0_var(--color-ink)]'>
          {loading && (
            <ul className='divide-y-2 divide-ink/10 p-0 m-0' aria-label='Loading headlines'>
              {Array.from({ length: 5 }).map((_, i) => (
                <li key={i} className='px-4 sm:px-6 py-4 animate-pulse flex items-center gap-4'>
                  <span className='kicker bg-paper text-ink/30 border-2 border-ink/20 px-2 py-1 w-10 text-center'>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className='h-4 bg-ink/10 flex-1' />
                </li>
              ))}
            </ul>
          )}

          {!loading && error && (
            <div className='p-8 text-center'>
              <p className='font-display text-2xl text-rust'>Khabar late ho gayi!</p>
              <p className='font-label text-sm text-ink/70 mt-2'>
                The live feed is unreachable right now. Try refreshing in a moment.
              </p>
            </div>
          )}

          {!loading && !error && (
            <ul className='divide-y-2 divide-ink/10 list-none p-0 m-0' aria-label='Election headlines'>
              {items.map((item, i) => (
                <motion.li
                  key={`${item.link}-${i}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i, 8) * 0.05 }}
                >
                  <a
                    href={item.link}
                    target='_blank'
                    rel='noreferrer'
                    className='flex items-start sm:items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4 hover:bg-saffron/40 transition-colors group'
                  >
                    <span className='kicker bg-paper text-rust border-2 border-ink px-2 py-1 shrink-0 mt-0.5 sm:mt-0'>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className='flex-1'>
                      <span className='font-label font-semibold text-ink text-sm sm:text-base leading-snug block group-hover:underline decoration-2 underline-offset-2'>
                        {item.title}
                      </span>
                      <span className='kicker text-ink/55 mt-1.5 block'>
                        {item.sourceName} · {timeAgo(item.publishedAt)}
                      </span>
                    </span>
                    <ExternalLink
                      size={15}
                      strokeWidth={2.5}
                      className='shrink-0 mt-1 sm:mt-0 text-ink/40 group-hover:text-rust transition-colors'
                      aria-hidden='true'
                    />
                  </a>
                </motion.li>
              ))}
            </ul>
          )}
        </div>

        <p className='kicker text-cream/70 mt-4'>
          {stale
            ? 'Showing cached / demo headlines — live feed unavailable'
            : 'Auto-refreshed every 10 minutes · aggregated from Google News'}
        </p>
      </div>
    </section>
  );
}
