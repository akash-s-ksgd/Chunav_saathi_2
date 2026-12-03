'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, Menu, UserRound, Vote } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { getSession, subscribeAuth, type AuthUser } from '@/lib/auth';

const NAV_LINKS = [
  { label: 'Elections', href: '/#election-watch' },
  { label: 'Explore', href: '/#explore' },
  { label: 'States', href: '/#states' },
  { label: 'News', href: '/#news' },
  { label: 'Guide', href: '/#official' },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const router = useRouter();

  useEffect(() => {
    setUser(getSession());
    return subscribeAuth(() => setUser(getSession()));
  }, []);

  return (
    <header className='sticky top-0 z-50 bg-cream border-b-2 border-ink'>
      <div className='tiranga-bar absolute top-0 left-0 right-0' aria-hidden='true' />
      <div className='mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-3'>
        {/* Left: hamburger */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label='Open menu'
            className='btn-poster bg-saffron w-11 h-11 flex items-center justify-center shrink-0'
          >
            <Menu size={20} strokeWidth={2.5} />
          </SheetTrigger>
          <SheetContent side='left' className='bg-cream border-r-2 border-ink w-72 p-0'>
            <SheetHeader className='border-b-2 border-ink bg-rust p-4'>
              <SheetTitle className='font-display-hi text-cream text-xl tracking-wide'>
                चुनाव साथी
              </SheetTitle>
            </SheetHeader>
            <nav className='flex flex-col p-4 gap-1' aria-label='Main menu'>
              {NAV_LINKS.map((link, i) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className='font-label font-700 font-bold uppercase tracking-widest text-sm px-3 py-3 rounded-none border-2 border-transparent hover:border-ink hover:bg-saffron transition-colors'
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <span className='text-rust mr-2'>{String(i + 1).padStart(2, '0')}</span>
                  {link.label}
                </Link>
              ))}
              <Link
                href='/assistant'
                onClick={() => setOpen(false)}
                className='font-label font-bold uppercase tracking-widest text-sm px-3 py-3 rounded-none border-2 border-transparent hover:border-ink hover:bg-saffron transition-colors'
              >
                <span className='text-chakra mr-2'>06</span>
                Assistant
              </Link>
              <Link
                href='/login'
                onClick={() => setOpen(false)}
                className='font-label font-bold uppercase tracking-widest text-sm px-3 py-3 rounded-none border-2 border-transparent hover:border-ink hover:bg-saffron transition-colors'
              >
                <span className='text-rust mr-2'>07</span>
                {user ? `Account · ${user.name.split(' ')[0]}` : 'Log in / Sign up'}
              </Link>
              <div className='zigzag-band my-4' aria-hidden='true' />
              <p className='text-xs leading-relaxed text-ink/70 px-3'>
                An independent voter-info platform. Not affiliated with the Election Commission of
                India.
              </p>
            </nav>
          </SheetContent>
        </Sheet>

        {/* Center: logotype */}
        <Link
          href='/'
          className='font-display-hi text-xl sm:text-2xl md:text-[1.7rem] text-rust whitespace-nowrap select-none'
          style={{ textShadow: '2px 2px 0 var(--color-ink)' }}
          aria-label='ChunavSaathi home'
        >
          चुनाव साथी
        </Link>

        {/* Right: actions */}
        <div className='flex items-center gap-2 shrink-0'>
          <Link
            href='/login'
            className='btn-poster bg-cream text-ink text-[0.68rem] sm:text-xs px-3 h-11 flex items-center gap-1.5'
            aria-label={user ? `Account — signed in as ${user.name}` : 'Log in or sign up'}
          >
            {user ? (
              <>
                <span className='w-6 h-6 rounded-full bg-saffron border-2 border-ink flex items-center justify-center font-display text-[0.65rem]'>
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className='hidden md:inline'>{user.name.split(' ')[0]}</span>
              </>
            ) : (
              <>
                <UserRound size={15} strokeWidth={2.5} className='hidden sm:block' />
                <span className='hidden sm:inline'>Log in</span>
                <LogIn size={15} strokeWidth={2.5} className='sm:hidden' />
              </>
            )}
          </Link>
          <button
            type='button'
            onClick={() => router.push('/assistant')}
            className='btn-poster bg-cream text-ink text-[0.68rem] sm:text-xs px-3 sm:px-4 h-11 flex items-center'
            aria-label='Open the Saathi AI assistant page'
          >
            Assistant
          </button>
          <a
            href='https://voters.eci.gov.in/form6'
            target='_blank'
            rel='noreferrer'
            className='btn-poster bg-saffron text-ink text-[0.68rem] sm:text-xs px-3 sm:px-5 h-11 flex items-center gap-2'
            style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
          >
            <Vote size={15} strokeWidth={2.5} className='hidden sm:block' />
            Register to vote
          </a>
        </div>
      </div>
    </header>
  );
}
