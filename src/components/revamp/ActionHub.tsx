'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, FileSearch, FilePlus2, Scale, Smartphone } from 'lucide-react';
import { InkFingerArt } from './Art';

const ACTIONS = [
  {
    title: 'Search the electoral roll',
    description: 'Find your voter registration by name, EPIC number or details.',
    href: 'https://electoralsearch.eci.gov.in/',
    icon: FileSearch,
    bg: 'var(--color-saffron)',
    tag: 'Most used',
    tagBg: 'var(--color-chakra)',
  },
  {
    title: 'Apply to register — Form 6',
    description: 'New voter? Get on the roll with the official ECI form.',
    href: 'https://voters.eci.gov.in/form6',
    icon: FilePlus2,
    bg: 'var(--color-cream)',
    tag: 'First-time voters',
    tagBg: 'var(--color-saffron)',
  },
  {
    title: 'Candidate affidavits',
    description: 'Check criminal and financial disclosures of any candidate.',
    href: 'https://affidavit.eci.gov.in/',
    icon: Scale,
    bg: 'var(--color-mist)',
    tag: 'Know before you vote',
    tagBg: 'var(--color-rust)',
  },
  {
    title: 'Voter Helpline app',
    description: 'Official ECI services in your pocket, on Android.',
    href: 'https://play.google.com/store/apps/details?id=com.eci.citizen',
    icon: Smartphone,
    bg: 'var(--color-cream)',
    tag: 'Official app',
    tagBg: 'var(--color-chakra)',
  },
];

export function ActionHub() {
  return (
    <section id='official' className='bg-cream py-14 sm:py-20' aria-labelledby='action-heading'>
      <div className='mx-auto max-w-6xl px-4'>
        <div className='grid lg:grid-cols-[1fr_auto] gap-6 items-end mb-8 sm:mb-12'>
          <div>
            <p className='kicker text-rust mb-2'>
              Official paperwork · <span lang='hi'>आधिकारिक सेवाएँ</span>
            </p>
            <h2
              id='action-heading'
              className='font-display text-4xl sm:text-5xl md:text-6xl text-ink'
              style={{ textShadow: '3px 3px 0 var(--color-saffron)' }}
            >
              GET IT DONE, OFFICIALLY
            </h2>
            <p className='mt-3 font-label text-sm text-ink/70 max-w-lg leading-relaxed'>
              These links go straight to Election Commission of India services. ChunavSaathi only
              points the way — the paperwork happens on official portals.
            </p>
          </div>
          <div className='hidden lg:block w-24 h-32 rotate-6 hover:rotate-0 transition-transform shrink-0'>
            <InkFingerArt className='w-full h-full drop-shadow-[4px_4px_0_rgba(0,0,0,1)]' />
          </div>
        </div>

        <div className='grid sm:grid-cols-2 gap-4 sm:gap-5'>
          {ACTIONS.map((action, i) => (
            <motion.a
              key={action.title}
              href={action.href}
              target='_blank'
              rel='noreferrer'
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
              className='group relative border-2 border-ink shadow-[5px_5px_0_var(--color-ink)] hover:shadow-[2px_2px_0_var(--color-ink)] hover:translate-x-[3px] hover:translate-y-[3px] transition-all p-5 sm:p-6 flex items-start gap-4'
              style={{ background: action.bg }}
            >
              <span className='btn-poster bg-cream w-12 h-12 shrink-0 flex items-center justify-center rounded-none'>
                <action.icon size={22} strokeWidth={2.5} />
              </span>
              <span className='flex-1'>
                <span className='kicker text-ink/70 block mb-1.5'>
                  <span
                    className='text-cream px-1.5 py-0.5 border border-ink mr-1.5 inline-block'
                    style={{ background: action.tagBg }}
                  >
                    {action.tag}
                  </span>
                  ECI official
                </span>
                <span className='font-display text-lg sm:text-xl text-ink block leading-tight'>
                  {action.title}
                </span>
                <span className='font-label text-sm text-ink/75 mt-1 block'>{action.description}</span>
              </span>
              <ArrowUpRight
                size={20}
                strokeWidth={2.5}
                className='shrink-0 text-ink/50 group-hover:text-rust group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all'
                aria-hidden='true'
              />
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
