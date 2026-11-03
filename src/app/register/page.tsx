import type { Metadata } from 'next';
import { AuthPageForm } from '@/components/auth/AuthPageForm';

export const metadata: Metadata = {
  title: 'Create an account | ChunavSaathi',
  description: 'Register for an independent ChunavSaathi voter-information account.',
};

function safeReturnTo(value?: string | string[]): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\')) {
    return '/';
  }
  try {
    const url = new URL(candidate, 'https://return.invalid');
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const params = await searchParams;
  return <main><AuthPageForm mode="register" returnTo={safeReturnTo(params.returnTo)} /></main>;
}
