import { Skeleton } from '@/components/ui/Skeleton';
const styles: Record<string, string> = {};

export default function HomeLoading() {
  return (
    <main className={styles.page} aria-label="Loading home page">
      <Skeleton height="3rem" />
      <Skeleton height="4rem" />
      <Skeleton height="28rem" />
      <Skeleton height="8rem" />
    </main>
  );
}
