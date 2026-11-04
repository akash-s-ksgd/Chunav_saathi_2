'use client';

import { Suspense, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ThemeProvider, useTheme } from '@/lib/theme-context';
import { ChatWidget } from '@/components/chat/ChatWidget';
import styles from './SiteChrome.module.css';

const navigation = [
  { href: '/map', label: 'Map' },
  { href: '/elections', label: 'Elections' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/booths', label: 'Booths' },
  { href: '/complaints', label: 'Complaints' },
  { href: '/news', label: 'Headlines' },
  { href: '/chat', label: 'Ask AI' },
];

function SiteNavigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={mobile ? styles.mobileNav : styles.desktopNav} aria-label="Main navigation">
      {navigation.map((item) => {
        const active = pathname === item.href
          || pathname.startsWith(`${item.href}/`)
          || (item.href === '/map' && pathname.startsWith('/states/'));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={active ? styles.activeLink : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SignInLink() {
  const pathname = usePathname();
  return (
    <Link className={styles.signIn} href={`/login?returnTo=${encodeURIComponent(pathname || '/')}`}>
      Sign in
    </Link>
  );
}

function OnboardingTracker() {
  const pathname = usePathname();
  const { user, profile, updateProfile } = useAuth();
  const attempted = useRef(false);

  useEffect(() => {
    if (pathname !== '/map' || !user || !profile || profile.onboardingChecklist.mapExplored || attempted.current) return;
    attempted.current = true;
    updateProfile({ mapExplored: true }, crypto.randomUUID()).catch((error: unknown) => {
      console.error('Could not update map onboarding progress:', error);
    });
  }, [pathname, profile, updateProfile, user]);

  return null;
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SiteChromeContent>{children}</SiteChromeContent>
    </ThemeProvider>
  );
}

function SiteChromeContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAdmin, loading, signOut, profile } = useAuth();
  const { theme, setTheme } = useTheme();

  async function handleSignOut() {
    await signOut();
    router.push('/');
  }

  return (
    <div className={styles.site}>
      <a className={styles.skipLink} href="#main-content">Skip to content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="/" aria-label="ChunavSaathi home">
            <span className={styles.brandMark} aria-hidden="true">CS</span>
            <span className={styles.brandText}>
              <strong>ChunavSaathi</strong>
              <small>Independent voter information</small>
            </span>
          </Link>

          <Suspense fallback={<nav className={styles.desktopNav} aria-label="Main navigation">{navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>}>
            <SiteNavigation />
          </Suspense>

          <div className={styles.account}>
            {loading ? (
              <span className={styles.accountPlaceholder} aria-label="Loading account" />
            ) : user ? (
              <details className={styles.userMenu}>
                <summary aria-label="Open account menu">
                  <span className={styles.avatar} aria-hidden="true">
                    {(user.displayName || user.email || 'V').slice(0, 1).toUpperCase()}
                  </span>
                  <span className={styles.accountName}>{user.displayName || user.email || 'Account'}</span>
                </summary>
                <div className={styles.menuPanel}>
                  <Link href="/profile">Profile</Link>
                  <Link href="/complaints">My complaints</Link>
                  {isAdmin && <Link href="/admin">Admin</Link>}
                  <button type="button" onClick={handleSignOut}>Sign out</button>
                </div>
              </details>
            ) : (
              <Suspense fallback={<Link className={styles.signIn} href="/login">Sign in</Link>}>
                <SignInLink />
              </Suspense>
            )}
          </div>
        </div>

        <Suspense fallback={<nav className={styles.mobileNav} aria-label="Main navigation">{navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>}>
          <SiteNavigation mobile />
        </Suspense>
      </header>

      <div id="main-content" className={styles.content}>{children}</div>

      <Suspense fallback={null}>
        <ChatWidget initialStateId={profile?.stateId ?? ''} />
      </Suspense>
      <Suspense fallback={null}>
        <OnboardingTracker />
      </Suspense>

      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <strong>ChunavSaathi</strong>
            <p>Independent civic information for voters. Not affiliated with the Election Commission of India.</p>
            <label className={styles.themeControl}>
              Theme
              <select
                value={theme}
                onChange={(event) => setTheme(event.target.value as 'system' | 'light' | 'dark')}
              >
                <option value="system">System preference</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
          </div>
          <div>
            <h2>Explore</h2>
            <Link href="/map">Map</Link>
            <Link href="/elections">Elections</Link>
            <Link href="/analytics">Analytics</Link>
            <Link href="/news">Headlines</Link>
            <Link href="/booths">Polling booths</Link>
          </div>
          <div>
            <h2>Account</h2>
            <Link href="/profile">Profile</Link>
            <Link href="/complaints">My complaints</Link>
            <Link href="/guide">Voter guide</Link>
            <a href="tel:1950">Voter helpline: 1950</a>
          </div>
          <div>
            <h2>About & official sources</h2>
            <Link href="/about">About and data sources</Link>
            <a href="https://voters.eci.gov.in/" target="_blank" rel="noreferrer">ECI Voters&apos; Service Portal</a>
            <a href="https://www.eci.gov.in/" target="_blank" rel="noreferrer">Election Commission of India</a>
            <a href="https://play.google.com/store/apps/details?id=com.eci.citizen" target="_blank" rel="noreferrer">Voter Helpline app</a>
          </div>
        </div>
        <p className={styles.disclaimer}>
          Information is provided for civic education. Always verify election details with official ECI sources.
        </p>
      </footer>
    </div>
  );
}
