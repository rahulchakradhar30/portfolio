import crypto from 'crypto';
import { type NextRequest, NextResponse } from 'next/server';
import { getClientIp } from './rateLimit';
import { applyAdminSecurityHeaders } from './adminAuth';
import { sendMail } from './mail';

export const VAULT_COOKIE_NAME = 'adminSecretsVault';
export const VAULT_TTL_MS = 10 * 60 * 1000; // Strict 10-minute absolute lifetime (no passive renewal)
export const VAULT_TTL_SEC = Math.floor(VAULT_TTL_MS / 1000);

function getVaultSigningKey(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CONFIG_ENCRYPTION_KEY ||
    process.env.FIREBASE_PRIVATE_KEY ||
    process.env.ADMIN_GOOGLE_EMAIL ||
    'fallback-local-dev-vault-secret'
  );
}

function shortHash(value: string): string {
  return crypto
    .createHash('sha256')
    .update(value || 'unknown')
    .digest('base64url')
    .slice(0, 12);
}

function getBindingHashes(request: NextRequest) {
  const ua = request.headers.get('user-agent') || 'unknown-ua';
  const ip = getClientIp(request);
  return {
    uaHash: shortHash(ua),
    ipHash: shortHash(ip),
    ip,
  };
}

function signPayload(payload: string): string {
  return crypto
    .createHmac('sha256', getVaultSigningKey())
    .update(payload)
    .digest('base64url');
}

export function createVaultToken(
  request: NextRequest,
  uid: string,
  method: 'PASSKEY' | 'TOTP'
): { token: string; expMs: number } {
  const expMs = Date.now() + VAULT_TTL_MS;
  const { uaHash, ipHash } = getBindingHashes(request);
  const payload = `${uid}.${expMs}.${uaHash}.${ipHash}.${method}`;
  const sig = signPayload(payload);
  return { token: `${payload}.${sig}`, expMs };
}

export function verifyVaultToken(
  request: NextRequest,
  expectedUid: string
): { valid: true; expMs: number; method: string } | { valid: false } {
  const token = request.cookies.get(VAULT_COOKIE_NAME)?.value;
  if (!token) return { valid: false };

  const parts = token.split('.');
  if (parts.length !== 6) return { valid: false };

  const [uid, expStr, uaHash, ipHash, method, sig] = parts;
  if (uid !== expectedUid) return { valid: false };

  const expMs = Number(expStr);
  if (!Number.isFinite(expMs) || Date.now() >= expMs) {
    return { valid: false };
  }

  const current = getBindingHashes(request);
  if (uaHash !== current.uaHash || ipHash !== current.ipHash) {
    return { valid: false };
  }

  const payload = `${uid}.${expStr}.${uaHash}.${ipHash}.${method}`;
  const expectedSig = signPayload(payload);

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  return { valid: true, expMs, method };
}

export function assertVaultSession(
  request: NextRequest,
  expectedUid: string
):
  | { ok: true; expMs: number; method: string }
  | { ok: false; response: NextResponse } {
  const check = verifyVaultToken(request, expectedUid);
  if (!check.valid) {
    const res = NextResponse.json(
      {
        success: false,
        code: 'VAULT_LOCKED',
        error: 'Vault is locked. Re-verify with Passkey or Authenticator to access Secrets & Env.',
      },
      { status: 403 }
    );
    applyAdminSecurityHeaders(res);
    return { ok: false, response: res };
  }
  return { ok: true, expMs: check.expMs, method: check.method };
}

export function attachVaultCookie(
  response: NextResponse,
  request: NextRequest,
  uid: string,
  method: 'PASSKEY' | 'TOTP'
): number {
  const { token, expMs } = createVaultToken(request, uid, method);
  applyAdminSecurityHeaders(response);
  response.cookies.set(VAULT_COOKIE_NAME, token, {
    maxAge: VAULT_TTL_SEC,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/admin/secrets',
  });
  return expMs;
}

export function clearVaultCookie(response: NextResponse): void {
  applyAdminSecurityHeaders(response);
  response.cookies.set(VAULT_COOKIE_NAME, '', {
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/admin/secrets',
  });
}

export function fireVaultAlertEmail(params: {
  to: string;
  event: 'unlocked' | 'rotated';
  detail: string;
  ip: string;
}): void {
  if (!params.to || !params.to.includes('@')) return;
  const subject =
    params.event === 'unlocked'
      ? '[Security Alert] Admin Secrets Vault Unlocked'
      : '[Security Alert] Admin Secret Rotated';
  const time = new Date().toISOString();
  const text = [
    `Action: ${subject}`,
    `Detail: ${params.detail}`,
    `IP Address: ${params.ip}`,
    `Time (UTC): ${time}`,
    '',
    'If this was not you, revoke your Vercel tokens, rotate your secrets, and sign out immediately.',
  ].join('\n');

  // Fire-and-forget so security email never blocks or breaks API response
  sendMail({ to: params.to, subject, text }).catch((err) => {
    console.warn('[vaultSession] Failed to send alert email:', err);
  });
}
