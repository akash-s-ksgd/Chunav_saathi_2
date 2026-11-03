import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth-server';
import type { AuthenticatedUser } from '@/lib/auth-server';

export async function requireVerifiedPage(returnTo: string): Promise<AuthenticatedUser> {
  const cookieStore = await cookies();
  const token = cookieStore.get('cs_token')?.value;
  const loginUrl = `/login?returnTo=${encodeURIComponent(returnTo)}`;
  if (!token) redirect(loginUrl);

  const auth = await requireUser(new Request('https://chunavsaathi.local', {
    headers: { cookie: `cs_token=${encodeURIComponent(token)}` },
  }));
  if (auth.errorResponse) {
    const reason = auth.errorResponse.status === 403 ? '&reason=verify' : '';
    redirect(`${loginUrl}${reason}`);
  }
  return auth.user;
}
