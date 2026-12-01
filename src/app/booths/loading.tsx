const styles: Record<string, string> = {};

export default function Loading() {
  return <main className={styles.page} aria-busy="true" aria-label="Loading booth search"><div className={styles.skeleton} /><div className={styles.skeleton} /></main>;
}
