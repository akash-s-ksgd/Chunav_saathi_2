/* ──────────────────────────────────────────────────────────────
 * In-Memory Rate Limiter (Per-Instance)
 * Enforces request limits on login-related actions and AI chat (2.5).
 * ────────────────────────────────────────────────────────────── */

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

export class InMemoryRateLimiter {
  private cache = new Map<string, RateLimitRecord>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;

    // Periodically clean expired entries every 5 minutes
    if (typeof setInterval !== 'undefined') {
      const timer = setInterval(() => {
        const now = Date.now();
        for (const [key, record] of this.cache.entries()) {
          if (now > record.resetAt) {
            this.cache.delete(key);
          }
        }
      }, 5 * 60 * 1000);
      if (timer.unref) {
        timer.unref();
      }
    }
  }

  /**
   * Check if a key is within limits and increment its counter.
   */
  public check(key: string): {
    isAllowed: boolean;
    remaining: number;
    resetAt: number;
  } {
    const now = Date.now();
    const record = this.cache.get(key);

    if (!record || now > record.resetAt) {
      const resetAt = now + this.windowMs;
      this.cache.set(key, { count: 1, resetAt });
      return {
        isAllowed: true,
        remaining: this.maxRequests - 1,
        resetAt,
      };
    }

    if (record.count >= this.maxRequests) {
      return {
        isAllowed: false,
        remaining: 0,
        resetAt: record.resetAt,
      };
    }

    record.count++;
    return {
      isAllowed: true,
      remaining: this.maxRequests - record.count,
      resetAt: record.resetAt,
    };
  }
}

/**
 * Helper to extract client identifier (IP or fallback) from Next.js Request.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}

// Pre-configured rate limiters
// Auth endpoints: 10 attempts per minute per IP
export const authRateLimiter = new InMemoryRateLimiter(10, 60 * 1000);

// Chat endpoint: 15 messages per minute per IP/user
export const chatRateLimiter = new InMemoryRateLimiter(15, 60 * 1000);
