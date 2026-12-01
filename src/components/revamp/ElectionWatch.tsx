'use client';

import { useMemo } from 'react';
import { MoveRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { getElectionsWithStatus, type ElectionWithStatus } from '@/lib/revamp/data';
import { BallotBoxArt } from './Art';

function statusChip(e: ElectionWithStatus) {
  if (e.status === 'ongoing') {
    return { text: 'Polling now', cls: 'bg-pink text-cream' };
  }
  if (e.status === 'upcoming') {
    const d = e.daysUntilStart;
    return {
      text: d > 1 ? `T-minus ${d} days` : d === 1 ? 'Tomorrow' : 'Today',
      cls: 'bg-saffron text-ink',
    };
  }
  return { text: 'Completed', cls: 'bg-cream text-ink/70' };
}

function fmtDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function ElectionWatch() {
  const elections = useMemo(
    () => getElectionsWithStatus().filter((e) => e.status !== 'completed').slice(0, 10),
    []
  );

  return (
    <section
      id='election-watch'
      className='relative bg-chakra border-y-2 border-ink py-14 sm:py-20 overflow-hidden'
      aria-labelledby='watch-heading'
    >
      <div className='mx-auto max-w-6xl px-4'>
        <div className='flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-12'>
          <div>
            <p className='kicker text-ink/80 mb-2'>
              Election watch · <span lang='hi'>चुनाव कैलेंडर</span>
            </p>
            <h2
              id='watch-heading'
              className='font-display text-4xl sm:text-5xl md:text-6xl text-cream'
              style={{ textShadow: '4px 4px 0 var(--color-ink)' }}
            >
              NEXT AT THE BALLOT
            </h2>
            <p className='mt-3 font-label text-sm text-ink/85 max-w-md leading-relaxed'>
              Expected assembly windows from bundled reference data. Official schedules are
              announced only by the ECI — verify before you plan.
            </p>
          </div>
          <div className='w-28 h-24 sm:w-36 sm:h-32 shrink-0 rotate-3 hover:rotate-0 transition-transform'>
            <BallotBoxArt className='w-full h-full drop-shadow-[4px_4px_0_rgba(0,0,0,1)]' />
          </div>
        </div>

        {/* horizontal scroll cards */}
        <div className='relative'>
          <div className='scrollbox overflow-x-auto pb-4 -mx-1 px-1'>
            <ul className='flex gap-4 sm:gap-5 w-max'>
              {elections.map((e, i) => {
                const chip = statusChip(e);
                return (
                  <motion.li
                    key={e.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: Math.min(i, 5) * 0.06 }}
                  >
                    <article className='w-60 sm:w-64 bg-cream border-2 border-ink p-4 shadow-[5px_5px_0_var(--color-ink)] hover:shadow-[2px_2px_0_var(--color-ink)] hover:translate-x-[3px] hover:translate-y-[3px] transition-all h-full flex flex-col'>
                      <div className='flex items-start justify-between gap-2'>
                        <p className='kicker text-rust'>{e.type === 'assembly' ? 'Vidhan Sabha' : e.type}</p>
                        <span className={`kicker px-2 py-0.5 border-2 border-ink ${chip.cls}`}>
                          {chip.text}
                        </span>
                      </div>
                      <h3 className='font-display text-xl sm:text-2xl text-ink mt-2 leading-tight'>
                        {e.stateName}
                      </h3>
                      <p lang='hi' className='text-sm text-ink/70 mt-0.5'>
                        {e.stateNameHi}
                      </p>
                      <div className='ticket-edge mt-3 px-3 py-2 bg-paper'>
                        <p className='text-xs font-label font-semibold text-ink'>
                          {fmtDate(e.windowStart)} → {fmtDate(e.windowEnd)}
                        </p>
                        <p className='text-[0.65rem] font-label text-ink/60 mt-0.5'>
                          Expected window · {e.year}
                        </p>
                      </div>
                      <p className='text-[0.65rem] kicker text-ink/50 mt-auto pt-3'>
                        {e.officialScheduleAnnounced ? 'Schedule announced' : 'Awaiting ECI schedule'}
                      </p>
                    </article>
                  </motion.li>
                );
              })}
            </ul>
          </div>
          {/* right-edge fade + scroll hint */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-y-0 right-0 w-14 sm:w-20 bg-gradient-to-l from-chakra to-transparent'
          />
          <p className='kicker text-ink/70 mt-1 flex items-center gap-1.5'>
            <MoveRight size={14} strokeWidth={2.5} aria-hidden='true' /> Swipe for more states
          </p>
        </div>
      </div>
    </section>
  );
}
