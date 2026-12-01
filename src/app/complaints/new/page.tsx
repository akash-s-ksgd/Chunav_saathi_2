import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ComplaintForm } from '@/components/complaints/ComplaintForm';
import { requireVerifiedPage } from '@/lib/auth-page';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'File a complaint | ChunavSaathi',
  description: 'Submit an election-related complaint to ChunavSaathi.',
};

export default async function NewComplaintPage() {
  await requireVerifiedPage('/complaints/new');
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'My complaints', href: '/complaints' }, { label: 'File a complaint' }]} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>Your account</p>
        <h1>File a complaint</h1>
        <p>Share an election-related issue. Avoid adding EPIC numbers, phone numbers, addresses, or other sensitive personal details.</p>
      </header>
      <ComplaintForm states={states} />
    </main>
  );
}
