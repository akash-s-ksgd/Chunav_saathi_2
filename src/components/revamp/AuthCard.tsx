'use client';

/* Shared login / sign-up card. Supports three ways in:
 *  Google · Email + password · Phone + OTP
 * See src/lib/auth.ts for the demo-mode contract. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  accountExists,
  createEmailAccount,
  decodeGoogleCredential,
  getSession,
  googleClientId,
  googleDemoUser,
  issueOtp,
  phoneUser,
  signIn,
  signOut,
  subscribeAuth,
  verifyEmailLogin,
  verifyOtp,
  type AuthUser,
} from '@/lib/auth';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const G_LOGO = (
  <svg viewBox='0 0 24 24' className='w-4 h-4' aria-hidden='true'>
    <path
      fill='#4285F4'
      d='M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.09 3.58-5.17 3.58-8.81z'
    />
    <path
      fill='#34A853'
      d='M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.86-3c-1.07.72-2.44 1.15-4.09 1.15-3.14 0-5.8-2.12-6.75-4.97H1.29v3.1A12 12 0 0 0 12 24z'
    />
    <path
      fill='#FBBC05'
      d='M5.25 14.27A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.27v-3.1H1.29a12 12 0 0 0 0 10.74l3.96-3.1z'
    />
    <path
      fill='#EA4335'
      d='M12 4.76c1.76 0 3.35.61 4.6 1.8l3.42-3.42A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.29 6.63l3.96 3.1c.95-2.85 3.61-4.97 6.75-4.97z'
    />
  </svg>
);

type Method = 'email' | 'phone';

const inputCls =
  'w-full border-2 border-ink bg-paper px-3 py-2.5 font-label text-sm text-ink placeholder:text-ink/40 focus:outline-none focus-visible:border-rust';

export function AuthCard({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const [session, setSession] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<Method>('email');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const gsiLoaded = useRef(false);

  const hasGoogle = useMemo(() => Boolean(googleClientId()), []);

  useEffect(() => {
    setSession(getSession());
    setReady(true);
    return subscribeAuth(() => setSession(getSession()));
  }, []);

  const finish = useCallback(
    (user: AuthUser) => {
      signIn(user);
      router.push('/');
    },
    [router]
  );

  /* ── Google ── */
  const onGoogle = useCallback(() => {
    setError(null);
    const clientId = googleClientId();
    if (!clientId) {
      setNotice('Google sign-in needs NEXT_PUBLIC_GOOGLE_CLIENT_ID — signed in with a demo profile for now.');
      finish(googleDemoUser());
      return;
    }
    setBusy(true);
    const start = () => {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: (resp) => {
          try {
            finish(decodeGoogleCredential(resp.credential));
          } catch {
            setError('Could not read the Google profile. Try again.');
            setBusy(false);
          }
        },
      });
      window.google?.accounts.id.prompt();
      setBusy(false);
    };
    if (gsiLoaded.current && window.google) {
      start();
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => {
      gsiLoaded.current = true;
      start();
    };
    s.onerror = () => {
      setError('Could not load Google Sign-In. Check your connection.');
      setBusy(false);
    };
    document.head.appendChild(s);
  }, [finish]);

  /* ── Email ── */
  const onEmail = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setNotice(null);
      if (!email.trim() || !password) {
        setError('Fill in both email and password.');
        return;
      }
      if (mode === 'signup') {
        if (name.trim().length < 2) {
          setError('Tell us your name.');
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        if (accountExists(email)) {
          setError('This email is already registered — log in instead.');
          return;
        }
        const res = createEmailAccount(name.trim(), email.trim(), password);
        if (!res.ok) {
          setError(res.error ?? 'Could not create the account.');
          return;
        }
        finish({
          id: `email-${email.toLowerCase()}`,
          name: name.trim(),
          email: email.trim(),
          provider: 'email',
          createdAt: new Date().toISOString(),
        });
      } else {
        const res = verifyEmailLogin(email.trim(), password);
        if (!res.ok || !res.user) {
          setError(res.error ?? 'Login failed.');
          return;
        }
        finish(res.user);
      }
    },
    [email, password, name, mode, finish]
  );

  /* ── Phone ── */
  const onSendOtp = useCallback(() => {
    setError(null);
    setNotice(null);
    const res = issueOtp(phone);
    if (!res.ok) {
      setError(res.error ?? 'Enter a valid mobile number.');
      return;
    }
    setOtpSent(true);
    setDemoCode(res.code ?? null);
    setNotice(`Demo mode — no SMS gateway connected yet. Your OTP is ${res.code}`);
  }, [phone]);

  const onVerifyOtp = useCallback(() => {
    setError(null);
    const res = verifyOtp(phone, otp);
    if (!res.ok) {
      setError(res.error ?? 'Incorrect OTP.');
      return;
    }
    finish(phoneUser(phone));
  }, [phone, otp, finish]);

  if (!ready) return null;

  /* ── signed-in state ── */
  if (session) {
    return (
      <div className='w-full max-w-md mx-auto border-2 border-ink bg-cream shadow-[8px_8px_0_var(--color-ink)]'>
        <div className='bg-rust text-cream p-5'>
          <p className='kicker text-cream/80'>Signed in · <span lang='hi'>स्वागत है</span></p>
          <h1 className='font-display text-3xl mt-2' style={{ textShadow: '3px 3px 0 var(--color-ink)' }}>
            NAMASTE, {session.name.split(' ')[0].toUpperCase()}!
          </h1>
        </div>
        <div className='p-5 sm:p-6 space-y-4'>
          <div className='border-2 border-ink bg-paper p-4 flex items-center gap-3'>
            <span className='w-12 h-12 rounded-full bg-saffron border-2 border-ink flex items-center justify-center font-display text-xl text-ink shrink-0'>
              {session.name.charAt(0).toUpperCase()}
            </span>
            <div className='min-w-0'>
              <p className='font-label font-bold text-ink truncate'>{session.name}</p>
              <p className='text-xs font-label text-ink/60 truncate'>
                {session.email ?? session.phone}
              </p>
              <p className='kicker text-rust mt-1'>via {session.provider}</p>
            </div>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Link href='/' className='btn-poster bg-saffron text-ink px-4 py-2.5 text-xs inline-flex items-center gap-1.5'>
              <ArrowRight size={13} strokeWidth={3} /> Explore the site
            </Link>
            <button
              type='button'
              onClick={() => {
                signOut();
                setNotice('You are signed out.');
              }}
              className='btn-poster bg-paper text-ink px-4 py-2.5 text-xs inline-flex items-center gap-1.5'
            >
              <LogOut size={13} strokeWidth={3} /> Sign out
            </button>
          </div>
          {notice && <p className='text-xs font-label text-ink/70'>{notice}</p>}
          <p className='text-[0.65rem] font-label text-ink/50 leading-relaxed'>
            Sessions live only in this browser (demo mode). Connecting a real backend will move
            them to secure server sessions.
          </p>
        </div>
      </div>
    );
  }

  /* ── signed-out state ── */
  return (
    <div className='w-full max-w-md mx-auto border-2 border-ink bg-cream shadow-[8px_8px_0_var(--color-ink)]'>
      <div className='bg-rust text-cream p-5'>
        <p className='kicker text-cream/80'>
          {mode === 'login' ? (
            <>Log in · <span lang='hi'>लॉग इन</span></>
          ) : (
            <>Sign up · <span lang='hi'>नया खाता</span></>
          )}
        </p>
        <h1 className='font-display text-4xl mt-2' style={{ textShadow: '3px 3px 0 var(--color-ink)' }}>
          {mode === 'login' ? 'WAPAS AA GAYE?' : 'BANO SAATHI!'}
        </h1>
        <p lang='hi' className='font-display-hi text-lg text-yellow mt-1' style={{ textShadow: '2px 2px 0 var(--color-ink)' }}>
          {mode === 'login' ? 'वापस आ गए?' : 'बनो साथी'}
        </p>
      </div>

      <div className='p-5 sm:p-6 space-y-4'>
        {/* Google */}
        <button
          type='button'
          onClick={onGoogle}
          disabled={busy}
          className='btn-poster bg-paper text-ink w-full px-4 py-3 text-sm font-label font-bold inline-flex items-center justify-center gap-2.5 disabled:opacity-50'
        >
          {G_LOGO} Continue with Google
        </button>

        <div className='flex items-center gap-3' aria-hidden='true'>
          <span className='flex-1 border-t-2 border-dashed border-ink/30' />
          <span className='kicker text-ink/50'>ya phir · or</span>
          <span className='flex-1 border-t-2 border-dashed border-ink/30' />
        </div>

        {/* method tabs */}
        <div className='grid grid-cols-2 gap-0 border-2 border-ink' role='tablist'>
          {(
            [
              { id: 'email', label: 'Email', icon: Mail },
              { id: 'phone', label: 'Phone', icon: Phone },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type='button'
              role='tab'
              aria-selected={method === t.id}
              onClick={() => {
                setMethod(t.id);
                setError(null);
                setNotice(null);
              }}
              className={`font-label font-bold uppercase tracking-wider text-xs py-2.5 inline-flex items-center justify-center gap-1.5 transition-colors ${
                method === t.id ? 'bg-ink text-cream' : 'bg-paper text-ink hover:bg-saffron/40'
              }`}
            >
              <t.icon size={13} strokeWidth={2.5} /> {t.label}
            </button>
          ))}
        </div>

        {method === 'email' ? (
          <form className='space-y-3' onSubmit={onEmail} noValidate>
            {mode === 'signup' && (
              <label className='block'>
                <span className='kicker text-ink/70 block mb-1.5'>Your name</span>
                <input
                  type='text'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder='Kusuma R'
                  autoComplete='name'
                  className={inputCls}
                />
              </label>
            )}
            <label className='block'>
              <span className='kicker text-ink/70 block mb-1.5'>Email</span>
              <input
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder='you@example.com'
                autoComplete='email'
                className={inputCls}
              />
            </label>
            <label className='block'>
              <span className='kicker text-ink/70 block mb-1.5'>Password</span>
              <input
                type='password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Min. 6 characters' : 'Your password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className={inputCls}
              />
            </label>
            <button
              type='submit'
              className='btn-poster bg-rust text-cream w-full px-4 py-3 text-sm font-label font-bold inline-flex items-center justify-center gap-2'
            >
              <KeyRound size={15} strokeWidth={2.5} />
              {mode === 'signup' ? 'Create account' : 'Log in'}
            </button>
          </form>
        ) : (
          <div className='space-y-3'>
            <label className='block'>
              <span className='kicker text-ink/70 block mb-1.5'>Mobile number</span>
              <span className='flex border-2 border-ink bg-paper'>
                <span className='px-3 py-2.5 font-label text-sm text-ink/70 border-r-2 border-ink bg-mist flex items-center'>
                  +91
                </span>
                <input
                  type='tel'
                  inputMode='numeric'
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setOtpSent(false);
                    setDemoCode(null);
                  }}
                  placeholder='98765 43210'
                  autoComplete='tel'
                  className={`${inputCls} border-0 flex-1`}
                />
              </span>
            </label>
            {!otpSent ? (
              <button
                type='button'
                onClick={onSendOtp}
                className='btn-poster bg-chakra text-cream w-full px-4 py-3 text-sm font-label font-bold inline-flex items-center justify-center gap-2'
              >
                <Phone size={15} strokeWidth={2.5} /> Send OTP
              </button>
            ) : (
              <>
                <label className='block'>
                  <span className='kicker text-ink/70 block mb-1.5'>
                    Enter the 6-digit OTP {demoCode && <span className='text-rust'>({demoCode})</span>}
                  </span>
                  <input
                    type='text'
                    inputMode='numeric'
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder='••••••'
                    className={`${inputCls} text-center tracking-[0.5em] font-display text-xl`}
                  />
                </label>
                <div className='flex gap-2'>
                  <button
                    type='button'
                    onClick={onVerifyOtp}
                    className='btn-poster bg-rust text-cream flex-1 px-4 py-3 text-sm font-label font-bold'
                  >
                    Verify &amp; continue
                  </button>
                  <button
                    type='button'
                    onClick={() => {
                      setOtp('');
                      onSendOtp();
                    }}
                    className='btn-poster bg-paper text-ink px-3 py-3 text-xs'
                  >
                    Resend
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {error && (
          <p role='alert' className='text-xs font-label text-rust border-2 border-rust bg-paper px-3 py-2'>
            {error}
          </p>
        )}
        {notice && !error && (
          <p className='text-xs font-label text-ink/70 border-2 border-ink/30 bg-paper px-3 py-2'>
            {notice}
          </p>
        )}

        <p className='text-center font-label text-sm text-ink/70'>
          {mode === 'login' ? (
            <>
              Naya ho?{' '}
              <Link href='/signup' className='font-bold text-rust underline decoration-2 underline-offset-4'>
                Banao account
              </Link>
            </>
          ) : (
            <>
              Pehle se account hai?{' '}
              <Link href='/login' className='font-bold text-rust underline decoration-2 underline-offset-4'>
                Log in karo
              </Link>
            </>
          )}
        </p>

        <p className='text-[0.65rem] font-label text-ink/50 leading-relaxed flex items-start gap-1.5'>
          <ShieldCheck size={13} strokeWidth={2.5} className='shrink-0 mt-0.5' />
          <span>
            Demo mode: accounts and sessions stay in this browser only. Google sign-in activates
            when <code className='text-[0.6rem]'>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> is set; email
            and phone verify against a real backend once wired (see README).
          </span>
        </p>
      </div>
    </div>
  );
}

export function AuthAvatarBadge({ user }: { user: AuthUser }) {
  return (
    <span className='w-6 h-6 rounded-full bg-saffron border-2 border-ink flex items-center justify-center font-display text-[0.65rem] text-ink'>
      {user.name.charAt(0).toUpperCase()}
    </span>
  );
}
