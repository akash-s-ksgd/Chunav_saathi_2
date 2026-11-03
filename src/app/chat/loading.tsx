import styles from './page.module.css';

export default function Loading() {
  return <main className={styles.loading} aria-busy="true" aria-label="Loading assistant"><div /><div /><div /></main>;
}
