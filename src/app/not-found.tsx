import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '404 — Page not found | ChunavSaathi',
};

export default function NotFound() {
  return (
    <div className='min-h-screen flex flex-col items-center justify-center gap-5 bg-cream px-4 text-center'>
      <p className='kicker bg-ink text-cream px-4 py-1.5 inline-block -rotate-1'>Voter-info platform · India</p>
      <h1
        className='font-display text-7xl sm:text-8xl text-rust leading-none'
        style={{ textShadow: '5px 5px 0 var(--color-ink)' }}
      >
        404
      </h1>
      <p lang='hi' className='font-display-hi text-2xl sm:text-3xl text-ink'>
        यह पता वोट नहीं देता!
      </p>
      <p className='font-label text-sm text-ink/70 max-w-md leading-relaxed'>
        This page is off the electoral roll — it may have moved, or the link is wrong. Head back
        to the main booth and try again.
      </p>
      <div className='flex flex-wrap items-center justify-center gap-3 mt-2'>
        <Link href='/' className='btn-poster bg-saffron text-ink px-6 py-3 text-sm'>
          Back to home
        </Link>
        <Link href='/assistant' className='btn-poster bg-cream text-ink px-6 py-3 text-sm'>
          Ask Saathi AI
        </Link>
      </div>
      <div className='tiranga-sweep w-40 h-1.5 mt-4' style={{ background: 'linear-gradient(to right, var(--color-saffron) 0 33.34%, #fff 33.34% 66.67%, var(--color-tiranga) 66.67% 100%)' }} aria-hidden='true' />
    </div>
  );
}
