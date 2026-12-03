export default function Loading() {
  return (
    <div className='min-h-screen flex flex-col items-center justify-center gap-5 bg-cream' role='status' aria-label='Loading ChunavSaathi'>
      <svg viewBox='0 0 100 100' className='w-16 h-16 chakra-spin' aria-hidden='true'>
        <circle cx='50' cy='50' r='44' fill='none' stroke='var(--color-chakra)' strokeWidth='5' strokeDasharray='10 7' />
        <circle cx='50' cy='50' r='26' fill='none' stroke='var(--color-rust)' strokeWidth='4' strokeDasharray='6 6' />
        <circle cx='50' cy='50' r='6' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='2' />
      </svg>
      <p lang='hi' className='font-display-hi text-2xl text-rust' style={{ textShadow: '2px 2px 0 var(--color-ink)' }}>
        चुनाव साथी
      </p>
      <p className='kicker text-ink/50'>Opening the booth…</p>
    </div>
  );
}
