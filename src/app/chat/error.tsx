'use client';

import { useEffect } from 'react';
const styles: Record<string, string> = {};

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Chat route error:', error);
  }, [error]);

  return (
    <main className={styles.errorPage} role="alert">
      <h1>The assistant could not be opened</h1>
      <p>Please retry. If the problem continues, try again later.</p>
      <button type="button" onClick={reset}>Try again</button>
    </main>
  );
}
