'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import styles from './page.module.css';

export default function LoginError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Login route failed:', error);
  }, [error]);

  return (
    <main className={styles.fallback}>
      <h1>Sign-in page unavailable</h1>
      <p>We could not load this page. Please try again.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </main>
  );
}
