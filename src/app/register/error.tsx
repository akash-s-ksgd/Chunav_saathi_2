'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
const styles: Record<string, string> = {};

export default function RegisterError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Registration route failed:', error);
  }, [error]);

  return (
    <main className={styles.fallback}>
      <h1>Registration page unavailable</h1>
      <p>We could not load this page. Please try again.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </main>
  );
}
