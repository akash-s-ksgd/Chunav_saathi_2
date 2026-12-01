'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
const styles: Record<string, string> = {};

export default function ElectionsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Elections route failed:', error);
  }, [error]);

  return (
    <main className={styles.page} role="alert">
      <h1>Election calendar unavailable</h1>
      <p>We could not load election records. Please try again.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </main>
  );
}
