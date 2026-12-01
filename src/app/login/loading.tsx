import { Skeleton } from '@/components/ui/Skeleton';
const styles: Record<string, string> = {};

export default function LoginLoading() {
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
