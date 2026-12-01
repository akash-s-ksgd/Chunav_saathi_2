const styles: Record<string, string> = {};

export default function Loading() {
  return <main className={styles.page} aria-busy="true" aria-label="Loading admin dashboard"><div className={styles.skeleton} /><div className={styles.skeleton} /></main>;
}
