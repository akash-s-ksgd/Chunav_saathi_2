'use client';

import { useEffect } from 'react';
import styles from './page.module.css';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Admin route error:', error);
  }, [error]);

  return <main className={styles.accessCard} role="alert"><h1>The admin dashboard could not be loaded</h1><p>Please try again.</p><button type="button" onClick={reset}>Try again</button></main>;
}
