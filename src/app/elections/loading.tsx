import { Skeleton } from '@/components/ui/Skeleton';
const styles: Record<string, string> = {};

export default function ElectionsLoading() {
  return (
    <main className={styles.page} aria-label="Loading elections">
      <Skeleton height="2.5rem" />
      <Skeleton height="4rem" />
      <Skeleton height="28rem" />
    </main>
  );
}
