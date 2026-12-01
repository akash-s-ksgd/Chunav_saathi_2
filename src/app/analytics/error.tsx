'use client';

import { useEffect } from 'react';
const styles: Record<string, string> = {};

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Analytics route error:', error);
  }, [error]);

  return (
    <main className={styles.page}>
      <section className={styles.messageCard} role="alert">
        <h1>Analytics could not be loaded</h1>
        <p>Something went wrong while opening this page. Please try again.</p>
        <button type="button" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
