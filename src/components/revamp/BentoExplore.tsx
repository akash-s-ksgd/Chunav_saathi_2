'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Map,
  MessageCircle,
  Newspaper,
  ShieldCheck,
  Store,
  Megaphone,
} from 'lucide-react';

const cardBase =
  'group relative border-2 border-ink shadow-[5px_5px_0_var(--color-ink)] hover:shadow-[2px_2px_0_var(--color-ink)] hover:translate-x-[3px] hover:translate-y-[3px] transition-all p-5 flex flex-col';

export function BentoExplore() {
  return (
    <section id='explore' className='bg-cream py-14 sm:py-20' aria-labelledby='explore-heading'>
      <div className='mx-auto max-w-6xl px-4'>
        <div className='mb-8 sm:mb-12'>
          <p className='kicker text-rust mb-2'>
            Explore ChunavSaathi · <span lang='hi'>एक जगह, सारी जानकारी</span>
          </p>
          <h2
            id='explore-heading'
            className='font-display text-4xl sm:text-5xl md:text-6xl text-ink'
            style={{ textShadow: '3px 3px 0 var(--color-chakra)' }}
          >
            THE WHOLE BALLOT
          </h2>
          <p className='mt-3 font-label text-sm text-ink/70 max-w-lg leading-relaxed'>
            Every tool for the Indian voter, on one card — pick what you need, skip the rest.
            All features are free, forever.
          </p>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 auto-rows-[minmax(140px,auto)]'>
          {/* AI chat — big card */}
          <motion.a
            id='ai'
            href='/assistant'
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`${cardBase} bg-rust text-cream sm:col-span-2 lg:row-span-2 min-h-[280px]`}
          >
            <div className='flex items-center gap-2'>
              <MessageCircle size={22} strokeWidth={2.5} />
              <span className='kicker'>Ask Saathi AI</span>
            </div>
            <h3 className='font-display text-2xl sm:text-3xl mt-3' style={{ textShadow: '3px 3px 0 var(--color-ink)' }}>
              PUCHHO KUCHH BHI
            </h3>
            <p className='text-sm text-cream/90 mt-1 font-label'>
              Grounded answers from reference data — <span lang='hi'>पूछो कुछ भी।</span>
            </p>
            {/* mock chat bubbles */}
            <div className='mt-4 space-y-2 font-label text-xs sm:text-sm max-w-sm'>
              <p className='bg-cream text-ink border-2 border-ink px-3 py-2 self-start rounded-none rounded-tr-lg w-fit ml-auto'>
                When is the Kerala 2026 election?
              </p>
              <p className='bg-ink text-cream border-2 border-ink px-3 py-2 rounded-none rounded-tl-lg w-fit'>
                Expected window: 1 Apr – 31 May 2026. Awaiting the official ECI schedule.
              </p>
            </div>
            <span className='kicker mt-auto pt-4 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Open the assistant <ArrowRight size={14} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Headlines */}
          <motion.a href='#news' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-saffron`}>
            <div className='flex items-center justify-between'>
              <Newspaper size={22} strokeWidth={2.5} />
              <span className='kicker bg-cream px-2 py-0.5 border-2 border-ink rotate-2'>Live feed</span>
            </div>
            <h3 className='font-display text-xl mt-2'>Headlines</h3>
            <p className='text-xs font-label text-ink/75 mt-1'>Word on the street, refreshed every 10 minutes.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Read <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Election calendar */}
          <motion.a href='#election-watch' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-cream`}>
            <div className='flex items-center justify-between'>
              <BookOpenCheck size={22} strokeWidth={2.5} />
              <span className='kicker bg-pinksoft px-2 py-0.5 border-2 border-ink -rotate-2'>2026 ready</span>
            </div>
            <h3 className='font-display text-xl mt-2'>Election calendar</h3>
            <p className='text-xs font-label text-ink/75 mt-1'>Expected poll windows for every state.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              See dates <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Voter guide */}
          <motion.a href='#official' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-mist`}>
            <div className='flex items-center justify-between'>
              <ShieldCheck size={22} strokeWidth={2.5} />
              <span className='kicker bg-cream px-2 py-0.5 border-2 border-ink rotate-1'>Official</span>
            </div>
            <h3 className='font-display text-xl mt-2'>Voter guide</h3>
            <p className='text-xs font-label text-ink/75 mt-1'>Register, correct, verify — the paperwork, sorted.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Get guided <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Map */}
          <motion.a href='#states' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-tiranga text-cream`}>
            <Map size={22} strokeWidth={2.5} />
            <h3 className='font-display text-xl mt-2'>State explorer</h3>
            <p className='text-xs font-label text-cream/90 mt-1'>Who rules where, with what majority.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Explore <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Analytics */}
          <motion.a href='#states' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-cream`}>
            <BarChart3 size={22} strokeWidth={2.5} />
            <h3 className='font-display text-xl mt-2'>Analytics</h3>
            <p className='text-xs font-label text-ink/75 mt-1'>Electors, alliances and turnout, visualised.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Crunch <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Booths */}
          <motion.a href='#states' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-cream`}>
            <Store size={22} strokeWidth={2.5} />
            <h3 className='font-display text-xl mt-2'>Booth finder</h3>
            <p className='text-xs font-label text-ink/75 mt-1'>Find your polling station and booth-level rolls.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Locate <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>

          {/* Complaints */}
          <motion.a href='#official' initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${cardBase} bg-saffron`}>
            <Megaphone size={22} strokeWidth={2.5} />
            <h3 className='font-display text-xl mt-2'>Complaints</h3>
            <p className='text-xs font-label text-ink/75 mt-1'>Raise and track election-related grievances.</p>
            <span className='kicker mt-auto pt-3 inline-flex items-center gap-1 group-hover:gap-2 transition-all'>
              Report <ArrowRight size={13} strokeWidth={3} />
            </span>
          </motion.a>
        </div>
      </div>
    </section>
  );
}
