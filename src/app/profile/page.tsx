import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { requireVerifiedPage } from '@/lib/auth-page';
import { states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Profile | ChunavSaathi',
  description: 'Manage your private voter-information profile.',
};

export default async function ProfilePage() {
  await requireVerifiedPage('/profile');
  return (
    <main className={styles.page}>
      <Breadcrumbs items={[{ label: 'Profile' }]} />
      <ProfileEditor states={states} />
    </main>
  );
}
