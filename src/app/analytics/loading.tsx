const styles: Record<string, string> = {};

export default function Loading() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading analytics">
      <div className={styles.skeletonTitle} />
      <div className={styles.skeletonGrid}><i /><i /><i /><i /></div>
      <div className={styles.skeletonPanel} />
    </main>
  );
}
