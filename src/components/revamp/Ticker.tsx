'use client';

import { states, totalElectors } from '@/lib/revamp/data';

const FACTS = [
  '96.8 Crore electors on the roll',
  '36 States & UTs tracked',
  '24 election records',
  'Vote is your voice — आवाज़ डालो',
  'Independent · Not affiliated with ECI',
];

export function Ticker() {
  const items = [
    ...states.map((s) => ({ text: s.name.toUpperCase(), hi: s.nameHi })),
    ...FACTS.map((f) => ({ text: f.toUpperCase(), hi: null as string | null })),
  ];

  // duplicate the track for a seamless loop
  const track = [...items, ...items];

  return (
    <section
      id='ticker'
      aria-label='States and facts ticker'
      className='relative bg-ink text-cream border-b-2 border-ink overflow-hidden py-3 select-none'
    >
      <div className='ticker-track' style={{ '--ticker-speed': '46s' } as React.CSSProperties}>
        {track.map((item, i) => (
          <span
            key={`${item.text}-${i}`}
            className='kicker flex items-center gap-3 px-4 whitespace-nowrap'
          >
            <span aria-hidden='true' className='text-saffron'>✦</span>
            <span>{item.text}</span>
            {item.hi && (
              <span lang='hi' className='text-saffron/90 font-normal tracking-normal'>
                {item.hi}
              </span>
            )}
          </span>
        ))}
      </div>
      {/* edge fades so text dissolves instead of clipping */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 bg-gradient-to-r from-ink to-transparent'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 bg-gradient-to-l from-ink to-transparent'
      />
    </section>
  );
}
