'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
const styles: Record<string, string> = {};

export default function MapError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Map route failed:', error);
  }, [error]);

  return (
    <main className={styles.page} role="alert">
      <h1>Map unavailable</h1>
      <p>We could not load the election map. Please try again.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </main>
  );
}
