import { NextRequest, NextResponse } from 'next/server';
import { verifySync } from 'otplib';
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
} from '@simplewebauthn/server';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { logAdminAudit } from '@/app/lib/adminAudit';
import {
  decryptSecret,
  getAdminSecurityDoc,
  resolveUsable2FAMethods,
  saveAdminSecurityDoc,
} from '@/app/lib/admin2FA';
import { asyncEnforceAdminRateLimit, getClientIp } from '@/app/lib/rateLimit';
import { rejectDisallowedOrigin } from '@/app/lib/security';
import { resolveWebAuthnParams } from '@/app/lib/webauthn';
import {
  attachVaultCookie,
  clearVaultCookie,
  fireVaultAlertEmail,
  verifyVaultToken,
} from '@/app/lib/vaultSession';

export const dynamic = 'force-dynamic';

// GET - Check current Vault lock state & available step-up methods
export async function GET(request: NextRequest) {
  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const uid = auth.decoded.uid;
  const check = verifyVaultToken(request, uid);
  const doc = await getAdminSecurityDoc(uid);
  const allMethods = resolveUsable2FAMethods(doc);
  // Vault accepts only phishing-resistant / offline step-up factors: Passkey & TOTP
  const usableMethods = allMethods.filter((m) => m === 'PASSKEY' || m === 'TOTP');

  if (check.valid) {
    return NextResponse.json(
      {
        success: true,
        unlocked: true,
        expMs: check.expMs,
        remainingSec: Math.max(0, Math.floor((check.expMs - Date.now()) / 1000)),
        method: check.method,
        usableMethods,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      unlocked: false,
      usableMethods,
    },
    { status: 200 }
  );
}

// POST - Step-up unlock via fresh Passkey or TOTP
export async function POST(request: NextRequest) {
  const originError = rejectDisallowedOrigin(request);
  if (originError) return originError;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  // Strict brute-force lockout: 5 attempts per 15 minutes
  const limit = await asyncEnforceAdminRateLimit({
    request,
    scope: 'admin-vault-unlock',
    max: 5,
    windowMs: 15 * 60_000,
  });
  if (!limit.ok) return limit.response;

  const uid = auth.decoded.uid;
  const email = auth.decoded.email || 'admin';
  const ip = getClientIp(request);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action || '');
    const doc = await getAdminSecurityDoc(uid);

    // 1. Fresh 6-digit Google Authenticator TOTP verification
    if (action === 'totp') {
      const code = String(body.code || '').replace(/\s+/g, '').trim();
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json(
          { success: false, error: 'Enter a valid 6-digit Authenticator code.' },
          { status: 400 }
        );
      }

      if (!doc.totp?.enabled || !doc.totp?.encryptedSecret) {
        return NextResponse.json(
          { success: false, error: 'Google Authenticator is not configured.' },
          { status: 400 }
        );
      }

      const secret = decryptSecret(doc.totp.encryptedSecret);
      const valid = verifySync({ token: code, secret, epochTolerance: 1 });
      if (!valid) {
        await logAdminAudit({
          request,
          email,
          action: 'secrets.vault_failed',
          status: 'failed',
          details: { method: 'TOTP' },
        });
        return NextResponse.json(
          { success: false, error: 'Invalid Authenticator code.' },
          { status: 403 }
        );
      }

      const res = NextResponse.json({ success: true, unlocked: true, method: 'TOTP' });
      const expMs = attachVaultCookie(res, request, uid, 'TOTP');
      await logAdminAudit({
        request,
        email,
        action: 'secrets.vault_unlocked',
        details: { method: 'TOTP', expMs },
      });
      fireVaultAlertEmail({
        to: email,
        event: 'unlocked',
        detail: 'Unlocked via Google Authenticator (TOTP) for 10 minutes',
        ip,
      });
      return res;
    }

    // 2. Request fresh WebAuthn Passkey challenge
    if (action === 'passkey_options') {
      if (!doc.passkeys || doc.passkeys.length === 0) {
        return NextResponse.json(
          { success: false, error: 'No Passkey is registered on this account.' },
          { status: 400 }
        );
      }

      const { rpID } = resolveWebAuthnParams(request);
      const options = await generateAuthenticationOptions({
        rpID,
        userVerification: 'preferred',
        allowCredentials: doc.passkeys.map((pk) => ({
          id: pk.id,
          ...(pk.transports?.length
            ? { transports: pk.transports as AuthenticatorTransportFuture[] }
            : {}),
        })),
      });

      await saveAdminSecurityDoc(uid, {
        pendingWebAuthnChallenge: options.challenge,
      });

      return NextResponse.json({ success: true, options }, { status: 200 });
    }

    // 3. Verify fresh WebAuthn Passkey assertion
    if (action === 'passkey_verify') {
      const authResponse = body.authResponse as AuthenticationResponseJSON;
      if (!authResponse || !doc.pendingWebAuthnChallenge || !doc.passkeys?.length) {
        return NextResponse.json(
          { success: false, error: 'Missing Passkey challenge or response.' },
          { status: 400 }
        );
      }

      const passkey = doc.passkeys.find((pk) => pk.id === authResponse.id);
      if (!passkey) {
        await logAdminAudit({
          request,
          email,
          action: 'secrets.vault_failed',
          status: 'failed',
          details: { method: 'PASSKEY', reason: 'unknown_credential' },
        });
        return NextResponse.json(
          { success: false, error: 'Unknown Passkey credential.' },
          { status: 403 }
        );
      }

      const { expectedOrigins, expectedRPIDs } = resolveWebAuthnParams(request);
      const verification = await verifyAuthenticationResponse({
        response: authResponse,
        expectedChallenge: doc.pendingWebAuthnChallenge,
        expectedOrigin: expectedOrigins,
        expectedRPID: expectedRPIDs,
        requireUserVerification: false,
        credential: {
          id: passkey.id,
          publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')),
          counter: passkey.counter,
          ...(passkey.transports?.length
            ? { transports: passkey.transports as AuthenticatorTransportFuture[] }
            : {}),
        },
      });

      // Always clear single-use challenge
      await saveAdminSecurityDoc(uid, { pendingWebAuthnChallenge: '' });

      if (!verification.verified) {
        await logAdminAudit({
          request,
          email,
          action: 'secrets.vault_failed',
          status: 'failed',
          details: { method: 'PASSKEY' },
        });
        return NextResponse.json(
          { success: false, error: 'Passkey verification failed.' },
          { status: 403 }
        );
      }

      // Update counter
      const updatedPasskeys = doc.passkeys.map((pk) =>
        pk.id === passkey.id
          ? { ...pk, counter: verification.authenticationInfo.newCounter }
          : pk
      );
      await saveAdminSecurityDoc(uid, { passkeys: updatedPasskeys });

      const res = NextResponse.json({
        success: true,
        unlocked: true,
        method: 'PASSKEY',
      });
      const expMs = attachVaultCookie(res, request, uid, 'PASSKEY');
      await logAdminAudit({
        request,
        email,
        action: 'secrets.vault_unlocked',
        details: { method: 'PASSKEY', expMs },
      });
      fireVaultAlertEmail({
        to: email,
        event: 'unlocked',
        detail: 'Unlocked via Hardware Passkey (WebAuthn) for 10 minutes',
        ip,
      });
      return res;
    }

    return NextResponse.json(
      { success: false, error: 'Invalid vault unlock action.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('[API] POST /api/admin/secrets/vault failed:', err);
    return NextResponse.json(
      { success: false, error: 'Vault verification error.' },
      { status: 500 }
    );
  }
}

// DELETE - Manually lock the Vault immediately
export async function DELETE(request: NextRequest) {
  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  await logAdminAudit({
    request,
    email: auth.decoded.email || 'admin',
    action: 'secrets.vault_locked',
    details: { manual: true },
  });

  const res = NextResponse.json({ success: true, unlocked: false }, { status: 200 });
  clearVaultCookie(res);
  return res;
}
