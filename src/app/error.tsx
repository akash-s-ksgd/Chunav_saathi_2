'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className='min-h-screen flex flex-col items-center justify-center gap-5 bg-cream px-4 text-center'>
      <p className='kicker bg-ink text-cream px-4 py-1.5 inline-block rotate-1'>Something broke</p>
      <h1
        className='font-display text-6xl sm:text-7xl text-rust leading-none'
        style={{ textShadow: '5px 5px 0 var(--color-ink)' }}
      >
        EVM GLITCH!
      </h1>
      <p lang='hi' className='font-display-hi text-2xl text-ink'>
        थोड़ी तकनीकी दिक्कत आ गई
      </p>
      <p className='font-label text-sm text-ink/70 max-w-md leading-relaxed'>
        An unexpected error occurred while loading this page. You can retry — or head back home and
        pick up where you left off.
      </p>
      {error.digest && (
        <p className='kicker text-ink/40'>ref: {error.digest}</p>
      )}
      <div className='flex flex-wrap items-center justify-center gap-3 mt-2'>
        <button type='button' onClick={reset} className='btn-poster bg-saffron text-ink px-6 py-3 text-sm'>
          Try again
        </button>
        <a href='/' className='btn-poster bg-cream text-ink px-6 py-3 text-sm'>
          Back to home
        </a>
      </div>
    </div>
  );
}
