import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ComplaintDetails } from '@/components/complaints/ComplaintDetails';
import { requireVerifiedPage } from '@/lib/auth-page';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Complaint details | ChunavSaathi',
  description: 'View and manage your complaint submission.',
};

export default async function ComplaintDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  await requireVerifiedPage(`/complaints/${encodeURIComponent(id)}`);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) notFound();

  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'My complaints', href: '/complaints' }, { label: 'Complaint details' }]} />
      <ComplaintDetails id={id} states={states} />
    </main>
  );
}
