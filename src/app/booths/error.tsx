'use client';

import { useEffect } from 'react';
const styles: Record<string, string> = {};

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Booth search route error:', error);
  }, [error]);

  return <main className={styles.errorPage} role="alert"><h1>Booth search could not be opened</h1><p>Please try again.</p><button type="button" onClick={reset}>Try again</button></main>;
}
