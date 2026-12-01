import { Skeleton } from '@/components/ui/Skeleton';
const styles: Record<string, string> = {};

export default function StateLoading() {
  return (
    <main className={styles.page} aria-label="Loading state information">
      <Skeleton height="1rem" width="12rem" />
      <Skeleton height="10rem" />
      <Skeleton height="6rem" />
      <Skeleton height="18rem" />
    </main>
  );
}
