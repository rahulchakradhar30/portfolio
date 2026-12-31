import { NextResponse } from 'next/server';
import { applyAdminSecurityHeaders } from '@/app/lib/adminAuth';

/**
 * Direct password/token login without 2FA is permanently disabled.
 * All admin sessions MUST pass through a verified 2FA endpoint:
 *   - /api/admin/auth/verify-otp
 *   - /api/admin/auth/totp/verify
 *   - /api/admin/auth/passkey/login-verify
 */
export async function POST() {
  const res = NextResponse.json(
    { error: 'Direct login is disabled. Two-factor authentication (2FA) is required.' },
    { status: 403 }
  );
  applyAdminSecurityHeaders(res);
  return res;
}
