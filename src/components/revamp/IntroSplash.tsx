'use client';

import { useEffect, useState } from 'react';

const SEEN_KEY = 'chunavsaathi-intro-seen';

/**
 * First-visit splash: a short, playful curtain-raiser with the
 * spinning chakra and the bouncing wordmark. Shows once per
 * browser session, respects reduced-motion, never blocks long.
 */
export function IntroSplash() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout>;
    let showTimer: ReturnType<typeof setTimeout>;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // async flip so the effect body itself performs no synchronous setState
    showTimer = setTimeout(() => setShow(true), 0);
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* private mode — fine */
    }
    hideTimer = setTimeout(() => setShow(false), reduced ? 300 : 1500);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!show) return null;

  const letters = 'चुनाव साथी'.split('');

  return (
    <div
      className='fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-rust'
      role='status'
      aria-label='ChunavSaathi is loading'
      style={{ animation: 'intro-fade 1.5s ease 0.6s both' }}
    >
      <style>{`
        @keyframes intro-fade {
          0%, 70% { opacity: 1; }
          100% { opacity: 0; visibility: hidden; }
        }
        @keyframes intro-letter-rise {
          0% { opacity: 0; transform: translateY(18px); }
          60% { opacity: 1; transform: translateY(-4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <svg viewBox='0 0 100 100' className='w-20 h-20 chakra-spin' aria-hidden='true'>
        <circle cx='50' cy='50' r='46' fill='none' stroke='var(--color-yellow)' strokeWidth='5' strokeDasharray='10 7' />
        <circle cx='50' cy='50' r='26' fill='none' stroke='var(--color-cream)' strokeWidth='4' strokeDasharray='6 6' />
        <circle cx='50' cy='50' r='6' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='2' />
      </svg>

      <p className='font-display-hi text-cream text-4xl sm:text-5xl flex' style={{ textShadow: '4px 4px 0 var(--color-ink)' }}>
        {letters.map((ch, i) => (
          <span
            key={i}
            style={{
              display: 'inline-block',
              animation: `intro-letter-rise 0.5s cubic-bezier(0.2,0.9,0.3,1.4) ${i * 0.06}s both`,
            }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        ))}
      </p>
      <p className='kicker text-cream/80'>Voter-info platform · India</p>
    </div>
  );
}
