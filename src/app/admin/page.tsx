import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { requireVerifiedPage } from '@/lib/auth-page';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Admin dashboard | ChunavSaathi',
  description: 'Manage complaint statuses and review data freshness.',
};

export default async function AdminPage() {
  const user = await requireVerifiedPage('/admin');
  if (user.role !== 'admin') {
    return (
      <main className={styles.page}>
        <section className={styles.accessCard}>
          <h1>Administrator access required</h1>
          <p>This account does not have the administrator role.</p>
          <Link href="/">Back to home</Link>
        </section>
      </main>
    );
  }
  return <main className={styles.page}><AdminDashboard states={states} /></main>;
}
