import type { Metadata } from 'next';
import { Nav } from '@/components/revamp/Nav';
import { Footer } from '@/components/revamp/Footer';
import { AuthCard } from '@/components/revamp/AuthCard';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Sign up · ChunavSaathi',
  description: 'Create your ChunavSaathi account with Google, email or phone.',
};

export default function SignupPage() {
  return (
    <div className='min-h-screen flex flex-col bg-cream'>
      <Nav />
      <main className='flex-1 w-full px-4 py-10 sm:py-14'>
        <div className='mb-6'>
          <Link
            href='/'
            className='kicker text-rust inline-flex items-center gap-1 hover:underline decoration-2 underline-offset-4'
          >
            <ArrowLeft size={14} strokeWidth={2.5} /> Back to home
          </Link>
        </div>
        <AuthCard mode='signup' />
      </main>
      <Footer />
    </div>
  );
}
