'use client';

import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { Starburst, VoterMedallionWoman, VoterMedallionMan } from './Art';

const WORDMARK = [
  ...'CHUNAV'.split(''),
  ' ',
  ...'SAATHI'.split(''),
];

const TILTS = [-4, 3, -2, 5, -3, 2, 0, -5, 4, -2, 3, -4];

/* Buttery eased glide — a longer, gentler drag than the default jump. */
function glideTo(element: HTMLElement) {
  const headerOffset = 64;
  const startY = window.scrollY;
  const endY = Math.max(0, element.getBoundingClientRect().top + startY - headerOffset);
  const distance = endY - startY;
  const duration = Math.min(1800, Math.max(700, Math.abs(distance) * 0.9));
  const startT = performance.now();
  const ease = (t: number) => 1 - Math.pow(1 - t, 3);

  const step = (now: number) => {
    const t = Math.min(1, (now - startT) / duration);
    window.scrollTo(0, startY + distance * ease(t));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function Hero() {
  const onScrollCue = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById('ticker');
    if (target) glideTo(target);
  }, []);

  return (
    <section
      id='top'
      className='relative bg-rust overflow-hidden'
      aria-label='ChunavSaathi — your election companion'
    >
      {/* tricolour hairline above the hero */}
      <div className='tiranga-bar absolute top-0 left-0 right-0 z-10' aria-hidden='true' />
      {/* side zigzag ribbons (desktop) */}
      <div className='zigzag-thin absolute left-0 top-0 bottom-0 w-3 sm:w-4 hidden lg:block' aria-hidden='true' style={{ height: '100%' }} />
      <div className='zigzag-thin absolute right-0 top-0 bottom-0 w-3 sm:w-4 hidden lg:block' aria-hidden='true' style={{ height: '100%' }} />

      <div className='relative mx-auto max-w-6xl px-4 py-14 sm:py-20 flex flex-col items-center text-center'>
        {/* top micro label */}
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className='kicker bg-ink text-cream px-4 py-1.5 inline-block -rotate-1'
        >
          Voter-info platform · India
        </motion.p>

        {/* starburst + wordmark */}
        <div className='relative mt-6 sm:mt-8 w-full flex flex-col items-center'>
          <Starburst
            className='absolute -top-2 sm:-top-6 left-1/2 -translate-x-1/2 w-56 h-56 sm:w-72 sm:h-72 opacity-30 animate-[spin_28s_linear_infinite] pointer-events-none'
            fill='var(--color-yellow)'
          />
          <h1
            className='relative font-display text-cream leading-[0.95] text-[13vw] sm:text-7xl md:text-8xl lg:text-[7.5rem] select-none flex flex-wrap justify-center gap-x-[0.35em]'
            aria-label='Chunav Saathi'
          >
            <span className='sr-only'>Chunav Saathi — चुनाव साथी</span>
            <span aria-hidden='true' className='flex whitespace-nowrap'>
              {WORDMARK.slice(0, 6).map((ch, i) => (
                <span
                  key={i}
                  className='wordmark-letter'
                  style={
                    {
                      '--tilt': `${TILTS[i] ?? 0}deg`,
                      '--delay': `${i * 0.09}s`,
                    } as React.CSSProperties
                  }
                >
                  {ch}
                </span>
              ))}
            </span>
            <span aria-hidden='true' className='flex whitespace-nowrap'>
              {WORDMARK.slice(7).map((ch, i) => (
                <span
                  key={i}
                  className='wordmark-letter'
                  style={
                    {
                      '--tilt': `${TILTS[i + 7] ?? 0}deg`,
                      '--delay': `${(i + 7) * 0.09}s`,
                    } as React.CSSProperties
                  }
                >
                  {ch}
                </span>
              ))}
            </span>
          </h1>

          {/* Devanagari accent wordmark */}
          <motion.p
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            lang='hi'
            className='relative font-display-hi text-saffron text-3xl sm:text-5xl mt-3 sm:mt-5'
            style={{ textShadow: '3px 3px 0 var(--color-ink)' }}
          >
            चुनाव साथी
          </motion.p>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className='relative font-label text-cream/95 max-w-xl mt-5 sm:mt-7 text-sm sm:text-base leading-relaxed'
        >
          Every state, every poll date, every headline and every official form — one loud,
          proud companion for the Indian voter. <span lang='hi'>लोकतंत्र का सार, एक जगह।</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          className='relative flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-6 sm:mt-8'
        >
          <a href='#explore' className='btn-poster bg-saffron text-ink px-6 py-3 text-sm'>
            Explore the platform
          </a>
          <a
            href='https://electoralsearch.eci.gov.in/'
            target='_blank'
            rel='noreferrer'
            className='btn-poster bg-cream text-ink px-6 py-3 text-sm'
          >
            Find my name on the roll
          </a>
        </motion.div>

        {/* voter medallions */}
        <div className='relative mt-10 sm:mt-12 flex items-end justify-center gap-3 sm:gap-14 max-w-full px-2'>
          <motion.div
            initial={{ opacity: 0, x: -30, rotate: -6 }}
            animate={{ opacity: 1, x: 0, rotate: -3 }}
            transition={{ delay: 0.8, type: 'spring', stiffness: 120 }}
            className='w-20 h-20 sm:w-36 sm:h-36 shrink-0'
          >
            <VoterMedallionWoman className='w-full h-full drop-shadow-[4px_4px_0_rgba(0,0,0,1)]' />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className='flex flex-col items-center gap-2 mb-2'
          >
            <span className='kicker bg-cream text-ink px-3 py-1 rotate-2 inline-block border-2 border-ink text-center'>
              96.98 Cr electors
            </span>
            <span className='kicker bg-saffron text-ink px-3 py-1 -rotate-2 inline-block border-2 border-ink text-center'>
              36 States &amp; UTs
            </span>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 30, rotate: 6 }}
            animate={{ opacity: 1, x: 0, rotate: 3 }}
            transition={{ delay: 0.8, type: 'spring', stiffness: 120 }}
            className='w-20 h-20 sm:w-36 sm:h-36 shrink-0'
          >
            <VoterMedallionMan className='w-full h-full drop-shadow-[4px_4px_0_rgba(0,0,0,1)]' />
          </motion.div>
        </div>

        {/* scroll cue */}
        <a
          href='#ticker'
          onClick={onScrollCue}
          aria-label='Scroll down'
          className='relative mt-10 sm:mt-12 flex flex-col items-center gap-1 text-cream'
        >
          <span className='kicker'>Scroll</span>
          <ChevronDown size={20} className='animate-bounce' aria-hidden='true' />
        </a>
      </div>

      {/* bottom zigzag into ticker */}
      <div className='zigzag-band' aria-hidden='true' />
    </section>
  );
}
