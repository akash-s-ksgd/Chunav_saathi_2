'use client';

import { useEffect } from 'react';
const styles: Record<string, string> = {};

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Complaint detail route error:', error);
  }, [error]);

  return <main className={styles.errorPage} role="alert"><h1>Complaint details could not be loaded</h1><p>Please try again.</p><button type="button" onClick={reset}>Try again</button></main>;
}
