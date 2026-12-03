'use client';

import { motion } from 'framer-motion';
import { states, elections, totalElectors } from '@/lib/revamp/data';
import { Starburst } from './Art';

export function StatsBand() {
  const stats = [
    {
      value: String(states.length),
      label: 'States & UTs',
      sub: 'Full profiles: CM, party, seats, electors',
      bg: 'var(--color-saffron)',
      rotate: '-rotate-2',
    },
    {
      value: (totalElectors / 1e7).toFixed(2) + ' Cr',
      label: 'Registered electors',
      sub: 'Reference data: 2024 final rolls',
      bg: 'var(--color-mist)',
      rotate: 'rotate-1',
    },
    {
      value: '10.48 L',
      label: 'Lakh polling stations',
      sub: 'Across every state and UT',
      bg: 'var(--color-cream)',
      rotate: '-rotate-1',
    },
    {
      value: String(elections.length),
      label: 'Election records',
      sub: 'Assembly windows 2026–2028',
      bg: 'var(--color-cream)',
      rotate: 'rotate-2',
    },
  ];

  return (
    <section className='bg-cream py-14 sm:py-20' aria-labelledby='stats-heading'>
      <div className='mx-auto max-w-6xl px-4'>
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12'>
          <div>
            <p className='kicker text-rust mb-2'>Know your numbers · <span lang='hi'>आंकड़े</span></p>
            <h2 id='stats-heading' className='font-display text-4xl sm:text-5xl md:text-6xl text-ink' style={{ textShadow: '3px 3px 0 var(--color-saffron)' }}>
              DEMOCRACY, COUNTED
            </h2>
          </div>
          <p className='text-sm text-ink/70 max-w-xs font-label'>
            Bundled reference data — not a live ECI feed. We count it so you can trust-check it.
          </p>
        </div>

        <div className='grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6'>
          {stats.map((stat, i) => (
            <motion.article
              key={stat.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.08 }}
              className={`relative border-2 border-ink p-4 sm:p-6 shadow-[5px_5px_0_var(--color-ink)] ${stat.rotate} hover:rotate-0 transition-transform`}
              style={{ background: stat.bg }}
            >
              <p className='font-display text-3xl sm:text-4xl md:text-5xl text-ink leading-none whitespace-nowrap'>
                {stat.value}
              </p>
              <p className='kicker text-ink mt-3'>{stat.label}</p>
              <p className='text-[0.7rem] text-ink/70 mt-1 leading-snug font-label'>{stat.sub}</p>
            </motion.article>
          ))}
        </div>

        {/* sticker strip */}
        <div className='mt-10 sm:mt-14 flex flex-wrap items-center justify-center gap-6 sm:gap-10'>
          <div className='relative w-24 h-24 sm:w-28 sm:h-28'>
            <Starburst className='absolute inset-0 w-full h-full' fill='var(--color-rust)' />
            <span className='absolute inset-0 flex items-center justify-center kicker text-cream text-center leading-tight px-3'>
              100% Free
            </span>
          </div>
          <div className='relative w-24 h-24 sm:w-28 sm:h-28 -rotate-6'>
            <Starburst className='absolute inset-0 w-full h-full' fill='var(--color-yellow)' />
            <span className='absolute inset-0 flex items-center justify-center kicker text-ink text-center leading-tight px-3'>
              No Ads
            </span>
          </div>
          <div className='relative w-24 h-24 sm:w-28 sm:h-28 rotate-3'>
            <Starburst className='absolute inset-0 w-full h-full' fill='var(--color-saffron)' />
            <span className='absolute inset-0 flex items-center justify-center kicker text-ink text-center leading-tight px-3'>
              Open Data
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
