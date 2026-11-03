import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth-server';
import { authRateLimiter, getClientIp } from '@/lib/rate-limiter';

export async function GET(request: Request) {
  // Rate limit check (2.5)
  const clientIp = getClientIp(request);
  const rateLimit = authRateLimiter.check(clientIp);

  if (!rateLimit.isAllowed) {
    return NextResponse.json(
      {
        error: 'Too many authentication attempts. Please wait a moment before trying again.',
        code: 'RATE_LIMITED',
      },
      {
        status: 429,
        headers: {
          'Retry-After': '60',
        },
      }
    );
  }

  // Server token verification and verification enforcement (2.2 & 2.3)
  const authResult = await requireUser(request);
  if (authResult.errorResponse) {
    return authResult.errorResponse;
  }

  return NextResponse.json({
    user: authResult.user,
  });
}
