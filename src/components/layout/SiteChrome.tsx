'use client';

import { Suspense, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ThemeProvider, useTheme } from '@/lib/theme-context';
import { ChatWidget } from '@/components/chat/ChatWidget';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Vote,
  BarChart3,
  Map,
  AlertCircle,
  Newspaper,
  MessageCircle,
  LogIn,
  User,
  Settings,
  LogOut,
  Menu,
  ChevronDown,
  Search,
  Shield,
  Globe,
  Users,
} from 'lucide-react';
import styles from './SiteChrome.module.css';

const navigation = [
  { href: '/map', label: 'Map', icon: MapPin },
  { href: '/elections', label: 'Elections', icon: Vote },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/booths', label: 'Booths', icon: Map },
  { href: '/complaints', label: 'Complaints', icon: AlertCircle },
  { href: '/news', label: 'Headlines', icon: Newspaper },
  { href: '/chat', label: 'Ask AI', icon: MessageCircle },
];

const motionLinkVariants = {
  initial: { opacity: 0, y: -10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 10 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

function SignInLink() {
  const pathname = usePathname();
  return (
    <>
      <LogIn className={styles.signInIcon} size={18} aria-hidden="true" />
      Sign in
    </>
  );
}

function SiteNavigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <motion.nav
      className={mobile ? styles.mobileNav : styles.desktopNav}
      aria-label="Main navigation"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      {navigation.map((item, index) => {
        const Icon = item.icon;
        const active = pathname === item.href
          || pathname.startsWith(`${item.href}/`)
          || (item.href === '/map' && pathname.startsWith('/states/'));
        return (
          <motion.div
            key={item.href}
            variants={motionLinkVariants}
            custom={index}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.15 }}
          >
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`${styles.navLink} ${active ? styles.activeLink : ''}`}
            >
              <Icon
                className={`${styles.navIcon} ${active ? styles.activeIcon : ''}`}
                size={20}
                aria-hidden="true"
              />
              <span className={styles.navLabel}>{item.label}</span>
              {active && (
                <motion.span
                  className={styles.activeIndicator}
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </Link>
          </motion.div>
        );
      })}
    </motion.nav>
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
  const pathname = usePathname();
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
        <div className={`${styles.headerInner} container`}>
          <Link className={styles.brand} href="/" aria-label="ChunavSaathi home">
            <motion.span
              className={styles.brandMark}
              aria-hidden="true"
              whileHover={{ rotate: 180, scale: 1.1 }}
              transition={{ duration: 0.3 }}
            >
              CS
            </motion.span>
            <span className={styles.brandText}>
              <strong>ChunavSaathi</strong>
              <small>Independent voter information</small>
            </span>
          </Link>

          <Suspense
            fallback={
              <motion.nav
                className={styles.desktopNav}
                aria-label="Main navigation"
                initial="initial"
                animate="animate"
                variants={staggerContainer}
              >
                {navigation.map((item) => (
                  <Link key={item.href} href={item.href}>{item.label}</Link>
                ))}
              </motion.nav>
            }
          >
            <AnimatePresence mode="wait">
              <SiteNavigation />
            </AnimatePresence>
          </Suspense>

          <div className={styles.account}>
            {loading ? (
              <div className={styles.accountPlaceholder} aria-hidden="true" />
            ) : user ? (
              <details className={styles.userMenu}>
                <motion.summary
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.1 }}
                >
                  <motion.div
                    className={styles.avatar}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.3, type: 'spring' }}
                    aria-hidden="true"
                  >
                    {(user.displayName || user.email || 'V').slice(0, 1).toUpperCase()}
                  </motion.div>
                  <span className={styles.accountName}>{user.displayName || user.email || 'Account'}</span>
                  <ChevronDown className={styles.chevron} size={16} aria-hidden="true" />
                </motion.summary>
                <motion.div
                  className={styles.menuPanel}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <Link href="/profile">
                    <User className={styles.menuIcon} size={18} aria-hidden="true" />
                    Profile
                  </Link>
                  <Link href="/complaints">
                    <AlertCircle className={styles.menuIcon} size={18} aria-hidden="true" />
                    My complaints
                  </Link>
                  {isAdmin && (
                    <Link href="/admin">
                      <Settings className={styles.menuIcon} size={18} aria-hidden="true" />
                      Admin
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className={styles.menuButton}
                  >
                    <LogOut className={styles.menuIcon} size={18} aria-hidden="true" />
                    Sign out
                  </button>
                </motion.div>
              </details>
            ) : (
              <Suspense
                fallback={
                  <motion.a
                    className={styles.signIn}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    href="/login"
                  >
                    Sign in
                  </motion.a>
                }
              >
                <motion.a
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.1 }}
                  href={`/login?returnTo=${encodeURIComponent(pathname || '/')}`}
                >
                  <SignInLink />
                </motion.a>
              </Suspense>
            )}
          </div>
        </div>

        <Suspense
          fallback={
            <motion.nav
              className={styles.mobileNav}
              aria-label="Main navigation"
              initial="initial"
              animate="animate"
              variants={staggerContainer}
            >
              {navigation.map((item) => (
                <Link key={item.href} href={item.href}>{item.label}</Link>
              ))}
            </motion.nav>
          }
        >
          <AnimatePresence mode="wait">
            <SiteNavigation mobile />
          </AnimatePresence>
        </Suspense>
      </header>

      <motion.main
        id="main-content"
        className={`${styles.content} container`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
      >
        {children}
      </motion.main>

      <Suspense fallback={null}>
        <ChatWidget initialStateId={profile?.stateId ?? ''} />
      </Suspense>
      <Suspense fallback={null}>
        <OnboardingTracker />
      </Suspense>

      <footer className={styles.footer}>
        <div className={`${styles.footerGrid} container`}>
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
