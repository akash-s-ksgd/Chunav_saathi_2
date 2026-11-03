import type { Metadata } from 'next';
import Link from 'next/link';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found | ChunavSaathi',
  description: 'The page you requested could not be found.',
};

export default function NotFound() {
  return (
    <main className={styles.page}>
      <p className={styles.code}>404</p>
      <h1>We can&apos;t find that page</h1>
      <p>Try the map, election calendar, voter guide, or return to the home page.</p>
      <nav aria-label="Suggested pages">
        <Link href="/">Home</Link>
        <Link href="/map">Map</Link>
        <Link href="/elections">Elections</Link>
        <Link href="/guide">Voter guide</Link>
      </nav>
    </main>
  );
}
