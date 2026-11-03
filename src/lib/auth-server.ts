/* ──────────────────────────────────────────────────────────────
 * Server-Side Auth Helper
 * Verifies Firebase ID token with firebase-admin (2.3).
 * Enforces email/phone verification (2.2).
 * Reads custom claim 'role' (citizen | admin).
 * Maps errors to plain language (Q13) and logs with requestId.
 * ────────────────────────────────────────────────────────────── */

import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getAdminAuth } from '@/lib/firebase-admin';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  role: 'citizen' | 'admin';
  emailVerified: boolean;
  phoneVerified: boolean;
  authTime: number;
}

export type AuthResult =
  | { user: AuthenticatedUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse };

/**
 * Extracts bearer token from Authorization header or cookies.
 */
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  // Check cookie header as fallback
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|;\s*)cs_token=([^;]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1]);
    }
  }

  return null;
}

/**
 * Validates the user token on server routes.
 * Rejects unauthenticated requests with 401.
 * Rejects unverified accounts with 403 (Phase 2.2).
 */
export async function requireUser(request: Request): Promise<AuthResult> {
  const requestId = uuidv4().slice(0, 8);
  const token = extractToken(request);

  if (!token) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        {
          error: 'Please sign in to access this feature.',
          code: 'UNAUTHENTICATED',
          requestId,
        },
        { status: 401 }
      ),
    };
  }

  try {
    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(token);

    const emailVerified = Boolean(decoded.email_verified);
    const phoneVerified = Boolean(decoded.phone_number);

    // Phase 2.2: Users need verified email or verified phone
    if (!emailVerified && !phoneVerified) {
      return {
        user: null,
        errorResponse: NextResponse.json(
          {
            error: 'Please verify your email address to access this feature.',
            code: 'UNVERIFIED_ACCOUNT',
            requestId,
          },
          { status: 403 }
        ),
      };
    }

    const role: 'citizen' | 'admin' = decoded.role === 'admin' ? 'admin' : 'citizen';

    const user: AuthenticatedUser = {
      uid: decoded.uid,
      email: decoded.email || null,
      displayName: typeof decoded.name === 'string' ? decoded.name : null,
      phoneNumber: decoded.phone_number || null,
      role,
      emailVerified,
      phoneVerified,
      authTime: decoded.auth_time,
    };

    return { user, errorResponse: null };
  } catch (err: unknown) {
    // Q13: Log technical details server-side with requestId, never expose stack traces to client
    console.error(`[AuthError ${requestId}] Token verification failed:`, err instanceof Error ? err.message : err);

    return {
      user: null,
      errorResponse: NextResponse.json(
        {
          error: 'Your session has expired. Please sign in again.',
          code: 'INVALID_SESSION',
          requestId,
        },
        { status: 401 }
      ),
    };
  }
}

/**
 * Validates that the user is an admin.
 */
export async function requireAdmin(request: Request): Promise<AuthResult> {
  const result = await requireUser(request);
  if (result.errorResponse) {
    return result;
  }

  if (result.user.role !== 'admin') {
    const requestId = uuidv4().slice(0, 8);
    return {
      user: null,
      errorResponse: NextResponse.json(
        {
          error: 'Administrator permissions are required to access this resource.',
          code: 'FORBIDDEN',
          requestId,
        },
        { status: 403 }
      ),
    };
  }

  return result;
}
