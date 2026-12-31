import crypto from 'crypto';
import { type NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from './firebaseAdmin';

export const ADMIN_SESSION_COOKIE = 'adminSession';
export const ADMIN_ACTIVITY_COOKIE = 'adminActivity';

// Strict session limits (down from 5 days!)
export const ADMIN_SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours absolute max
export const ADMIN_SESSION_MAX_AGE_SEC = Math.floor(ADMIN_SESSION_MAX_AGE_MS / 1000);
export const ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes server-enforced idle limit

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.FIREBASE_PRIVATE_KEY ||
    process.env.ADMIN_GOOGLE_EMAIL ||
    'fallback-local-dev-secret-change-in-prod'
  );
}

export function signActivityToken(uid: string, timestampMs: number): string {
  const payload = `${uid}.${timestampMs}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyActivityToken(token: string | undefined, expectedUid: string): number | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [uid, tsStr, sig] = parts;
  if (uid !== expectedUid) return null;
  const ts = Number(tsStr);
  if (!Number.isFinite(ts) || ts <= 0) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${uid}.${tsStr}`)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return ts;
}

export function applyAdminSecurityHeaders(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function attachAdminSessionCookies(
  response: NextResponse,
  sessionCookie: string,
  uid: string
) {
  const isProd = process.env.NODE_ENV === 'production';
  applyAdminSecurityHeaders(response);

  response.cookies.set(ADMIN_SESSION_COOKIE, sessionCookie, {
    maxAge: ADMIN_SESSION_MAX_AGE_SEC,
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
  });

  response.cookies.set(ADMIN_ACTIVITY_COOKIE, signActivityToken(uid, Date.now()), {
    maxAge: ADMIN_SESSION_MAX_AGE_SEC,
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
  });
}

export function refreshAdminActivityCookie(response: NextResponse, uid: string) {
  const isProd = process.env.NODE_ENV === 'production';
  response.cookies.set(ADMIN_ACTIVITY_COOKIE, signActivityToken(uid, Date.now()), {
    maxAge: ADMIN_SESSION_MAX_AGE_SEC,
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
  });
}

export function clearAdminSessionCookies(response: NextResponse) {
  const isProd = process.env.NODE_ENV === 'production';
  applyAdminSecurityHeaders(response);
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    maxAge: 0,
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
  });
  response.cookies.set(ADMIN_ACTIVITY_COOKIE, '', {
    maxAge: 0,
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
  });
}

function unauthorized(message: string, status: number = 401) {
  const res = NextResponse.json({ error: message }, { status });
  if (status === 401) {
    clearAdminSessionCookies(res);
  } else {
    applyAdminSecurityHeaders(res);
  }
  return res;
}

export async function assertAdminSession(request: NextRequest) {
  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!sessionCookie) {
    return { ok: false as const, response: unauthorized('Not authenticated') };
  }

  try {
    // checkRevoked = true ensures revoked sessions fail immediately
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
    const allowedEmail = process.env.ADMIN_GOOGLE_EMAIL?.toLowerCase();
    const userEmail = decoded.email?.toLowerCase();

    if (!allowedEmail) {
      return {
        ok: false as const,
        response: unauthorized('Admin login is not configured. Set ADMIN_GOOGLE_EMAIL.', 500),
      };
    }

    if (!userEmail || userEmail !== allowedEmail) {
      return { ok: false as const, response: unauthorized('Forbidden', 403) };
    }

    // 1. Hard server-side absolute max session lifetime (2 hours from sign-in)
    const authTimeMs = Number(decoded.auth_time || 0) * 1000;
    if (authTimeMs > 0 && Date.now() - authTimeMs > ADMIN_SESSION_MAX_AGE_MS) {
      return {
        ok: false as const,
        response: unauthorized('Session expired (maximum duration reached). Please sign in again.'),
      };
    }

    // 2. Hard server-side idle timeout (15 min) — defeats closed laptops & stale tabs
    const activityToken = request.cookies.get(ADMIN_ACTIVITY_COOKIE)?.value;
    const lastActiveMs = verifyActivityToken(activityToken, decoded.uid);
    if (!lastActiveMs || Date.now() - lastActiveMs > ADMIN_IDLE_TIMEOUT_MS) {
      return {
        ok: false as const,
        response: unauthorized('Session expired due to inactivity. Please sign in again.'),
      };
    }

    return { ok: true as const, decoded };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Session verification failed';
    return { ok: false as const, response: unauthorized(`Invalid or expired session: ${message}`) };
  }
}

export async function verifyAdminSessionWithRetry(request: NextRequest, maxRetries = 2) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const result = await assertAdminSession(request);
    if (result.ok) return result;
    if (attempt === maxRetries - 1) return result;
    await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
  }
  return { ok: false as const, response: unauthorized('Session verification failed') };
}
