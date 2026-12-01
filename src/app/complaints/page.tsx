import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ComplaintList } from '@/components/complaints/ComplaintList';
import { requireVerifiedPage } from '@/lib/auth-page';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'My complaints | ChunavSaathi',
  description: 'View and manage your election-related complaints.',
};

export default async function ComplaintsPage() {
  await requireVerifiedPage('/complaints');
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'My complaints' }]} />
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>Your account</p><h1>My complaints</h1><p>Only you can see your submissions. You can edit or delete a complaint while it is pending.</p></div>
        <Link className={styles.primaryLink} href="/complaints/new">File a complaint</Link>
      </header>
      <ComplaintList states={states} />
    </main>
  );
}
