import styles from './page.module.css';

export default function Loading() {
  return <main className={styles.page} aria-busy="true" aria-label="Loading headlines"><div className={styles.skeleton} /><div className={styles.skeleton} /></main>;
}
