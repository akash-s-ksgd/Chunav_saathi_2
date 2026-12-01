'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang='en'>
      <body style={{ margin: 0, minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', background: '#f3f0e7', fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: '1rem' }}>
        <p style={{ margin: 0, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.72rem' }}>Something broke</p>
        <h1 style={{ margin: 0, fontSize: '3rem', color: '#d1502b', textShadow: '4px 4px 0 #1a1a1a' }}>EVM GLITCH!</h1>
        <p style={{ margin: 0, color: '#444', fontSize: '0.9rem', maxWidth: '26rem' }}>
          A critical error occurred. Retry, or reload the home page.
        </p>
        {error.digest && <p style={{ margin: 0, fontSize: '0.7rem', color: '#999' }}>ref: {error.digest}</p>}
        <button type='button' onClick={reset} style={{ marginTop: '0.5rem', border: '2px solid #1a1a1a', background: '#ff9933', color: '#1a1a1a', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.8rem', padding: '0.75rem 1.5rem', boxShadow: '4px 4px 0 #1a1a1a', cursor: 'pointer' }}>
          Try again
        </button>
      </body>
    </html>
  );
}
