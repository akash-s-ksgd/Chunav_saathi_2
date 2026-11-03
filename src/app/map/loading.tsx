import { Skeleton } from '@/components/ui/Skeleton';
import styles from './page.module.css';

export default function MapLoading() {
  return (
    <main className={styles.page} aria-label="Loading map">
      <Skeleton height="2.5rem" />
      <Skeleton height="42rem" />
    </main>
  );
}
