/* ──────────────────────────────────────────────────────────────
 * ChunavSaathi auth — client-side session store.
 *
 * DEMO MODE by design (same philosophy as the Saathi AI assistant):
 * everything runs locally in the browser so the site works out of
 * the box. Swap the marked TODO hooks for real API calls when a
 * backend is connected.
 *
 *  - Google  : real Google Identity Services flow when
 *              NEXT_PUBLIC_GOOGLE_CLIENT_ID is set; otherwise a
 *              clearly-labelled demo profile signs in.
 *  - Email   : accounts are stored in localStorage (demo), so
 *              sign-up → log-in round-trips work locally.
 *  - Phone   : demo OTP is generated client-side and shown in the
 *              UI; replace issueOtp/verifyOtp with API calls.
 * ────────────────────────────────────────────────────────────── */

'use client';

export interface AuthUser {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  picture?: string;
  provider: 'google' | 'email' | 'phone';
  createdAt: string;
}

interface EmailAccount {
  name: string;
  email: string;
  password: string; // demo only — never do this in production
  createdAt: string;
}

const SESSION_KEY = 'chunavsaathi-user-v1';
const ACCOUNTS_KEY = 'chunavsaathi-accounts-v1';
const OTP_KEY = 'chunavsaathi-otp-v1';
const EVENT = 'chunavsaathi-auth-change';

/* ── session ──────────────────────────────────────────────── */

export function getSession(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function signIn(user: AuthUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(EVENT));
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(EVENT));
}

/** Subscribe to session changes (returns an unsubscribe fn). */
export function subscribeAuth(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

/* ── email accounts (demo backend) ────────────────────────── */

function readAccounts(): Record<string, EmailAccount> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? '{}') as Record<string, EmailAccount>;
  } catch {
    return {};
  }
}

function writeAccounts(a: Record<string, EmailAccount>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a));
}

export function accountExists(email: string): boolean {
  return Boolean(readAccounts()[email.toLowerCase()]);
}

export function createEmailAccount(
  name: string,
  email: string,
  password: string
): { ok: boolean; error?: string } {
  const key = email.toLowerCase();
  const accounts = readAccounts();
  if (accounts[key]) return { ok: false, error: 'An account with this email already exists. Try logging in.' };
  accounts[key] = { name, email: key, password, createdAt: new Date().toISOString() };
  writeAccounts(accounts);
  /* TODO(backend): POST /api/auth/signup { name, email, password } */
  return { ok: true };
}

export function verifyEmailLogin(
  email: string,
  password: string
): { ok: boolean; user?: AuthUser; error?: string } {
  const acc = readAccounts()[email.toLowerCase()];
  if (!acc) return { ok: false, error: 'No account found for this email. Sign up first.' };
  if (acc.password !== password) return { ok: false, error: 'Incorrect password.' };
  return {
    ok: true,
    user: {
      id: `email-${email.toLowerCase()}`,
      name: acc.name,
      email: acc.email,
      provider: 'email',
      createdAt: acc.createdAt,
    },
  };
  /* TODO(backend): POST /api/auth/login { email, password } */
}

/* ── phone OTP (demo backend) ─────────────────────────────── */

export function issueOtp(phone: string): { ok: boolean; code?: string; error?: string } {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return { ok: false, error: 'Enter a valid 10-digit mobile number.' };
  /* TODO(backend): POST /api/auth/otp/send { phone } → SMS the code */
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const store = { phone: digits.slice(-10), code, expires: Date.now() + 5 * 60 * 1000 };
  localStorage.setItem(OTP_KEY, JSON.stringify(store));
  return { ok: true, code }; // demo: the UI shows the code instead of an SMS
}

export function verifyOtp(phone: string, code: string): { ok: boolean; error?: string } {
  const digits = phone.replace(/\D/g, '').slice(-10);
  try {
    const store = JSON.parse(localStorage.getItem(OTP_KEY) ?? 'null') as
      | { phone: string; code: string; expires: number }
      | null;
    if (!store || store.phone !== digits) return { ok: false, error: 'Request a fresh OTP first.' };
    if (Date.now() > store.expires) return { ok: false, error: 'OTP expired — request a new one.' };
    if (store.code !== code.trim()) return { ok: false, error: 'Incorrect OTP. Try again.' };
    localStorage.removeItem(OTP_KEY);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Something went wrong. Request a new OTP.' };
  }
  /* TODO(backend): POST /api/auth/otp/verify { phone, code } */
}

export function phoneUser(phone: string): AuthUser {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return {
    id: `phone-+91${digits}`,
    name: `Voter ••${digits.slice(-4)}`,
    phone: `+91 ${digits}`,
    provider: 'phone',
    createdAt: new Date().toISOString(),
  };
}

/* ── Google Identity Services ─────────────────────────────── */

export function googleClientId(): string | undefined {
  const id = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  return id && id.length > 10 ? id : undefined;
}

interface GoogleCredentialPayload {
  sub: string;
  name?: string;
  email?: string;
  picture?: string;
}

export function decodeGoogleCredential(jwt: string): AuthUser {
  const payload = JSON.parse(
    atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
  ) as GoogleCredentialPayload;
  return {
    id: `google-${payload.sub}`,
    name: payload.name ?? 'Google User',
    email: payload.email,
    picture: payload.picture,
    provider: 'google',
    createdAt: new Date().toISOString(),
  };
}

export function googleDemoUser(): AuthUser {
  return {
    id: 'google-demo',
    name: 'Google Demo User',
    email: 'demo.user@gmail.com',
    provider: 'google',
    createdAt: new Date().toISOString(),
  };
}

/* Google accounts. On the server the token is verified at
 * https://oauth2.googleapis.com/tokeninfo?id_token=... before a
 * session is created; the client-side decode above is only used
 * to pre-fill the profile in demo mode. */
