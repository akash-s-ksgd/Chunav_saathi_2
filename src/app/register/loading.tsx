import { Skeleton } from '@/components/ui/Skeleton';
const styles: Record<string, string> = {};

export default function RegisterLoading() {
  return (
    <main className={styles.loading}>
      <Skeleton height="2.5rem" />
      <Skeleton height="1rem" />
      <Skeleton height="3rem" />
      <Skeleton height="3rem" />
      <Skeleton height="3rem" />
    </main>
  );
}
