import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, clearAdminSessionCookies } from '@/app/lib/adminAuth';
import { getAdminAuth } from '@/app/lib/firebaseAdmin';
import { enforceRateLimit } from '@/app/lib/rateLimit';
import { rejectDisallowedOrigin } from '@/app/lib/security';

export async function POST(request: NextRequest) {
  const originError = rejectDisallowedOrigin(request);
  if (originError) return originError;

  const limit = enforceRateLimit({ request, scope: 'admin-logout', max: 20, windowMs: 60_000 });
  if (!limit.ok) return limit.response;

  // Best-effort server-side revocation so any copied cookie becomes invalid immediately
  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (sessionCookie) {
    try {
      const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, false);
      await getAdminAuth().revokeRefreshTokens(decoded.uid);
    } catch {
      // Ignore invalid/already-expired cookie during logout
    }
  }

  const response = NextResponse.json({ success: true }, { status: 200 });
  clearAdminSessionCookies(response);
  return response;
}
