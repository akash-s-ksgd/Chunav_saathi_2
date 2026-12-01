'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
const styles: Record<string, string> = {};

export default function StateError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('State details route failed:', error);
  }, [error]);

  return (
    <main className={styles.page} role="alert">
      <h1>State information unavailable</h1>
      <p className={styles.empty}>We could not load these state details. Please try again.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </main>
  );
}
