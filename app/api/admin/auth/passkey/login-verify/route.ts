import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthenticationResponse, AuthenticationResponseJSON, AuthenticatorTransportFuture } from '@simplewebauthn/server';
import { getAdminAuth } from '@/app/lib/firebaseAdmin';
import { logAdminAudit } from '@/app/lib/adminAudit';
import {
  ADMIN_SESSION_MAX_AGE_MS,
  attachAdminSessionCookies,
} from '@/app/lib/adminAuth';
import { getAdminSecurityDoc, saveAdminSecurityDoc, resolveUsable2FAMethods } from '@/app/lib/admin2FA';
import { asyncEnforceAdminRateLimit } from '@/app/lib/rateLimit';
import { rejectDisallowedOrigin } from '@/app/lib/security';
import { resolveWebAuthnParams } from '@/app/lib/webauthn';

// Use strict centralized session lifetime (2 hours max + 15 min idle)

export async function POST(request: NextRequest) {
  try {
    const originError = rejectDisallowedOrigin(request);
    if (originError) return originError;

    const limit = await asyncEnforceAdminRateLimit({ request, scope: 'admin-passkey-verify', max: 6, windowMs: 60_000 });
    if (!limit.ok) return limit.response;

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const body = (payload && typeof payload === 'object') ? (payload as Record<string, unknown>) : {};
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
    const authResponse = body.authResponse as AuthenticationResponseJSON;

    if (!idToken || idToken.length < 20) {
      return NextResponse.json({ error: 'Missing ID token' }, { status: 400 });
    }

    if (!authResponse) {
      return NextResponse.json({ error: 'Missing passkey authentication response' }, { status: 400 });
    }

    const decodedIdToken = await getAdminAuth().verifyIdToken(idToken, true);
    const email = decodedIdToken.email?.toLowerCase();
    const allowedEmail = process.env.ADMIN_GOOGLE_EMAIL?.toLowerCase();

    if (!allowedEmail || !email || email !== allowedEmail) {
      return NextResponse.json({ error: 'This account is not authorized for admin access.' }, { status: 403 });
    }

    const uid = decodedIdToken.uid;
    const doc = await getAdminSecurityDoc(uid);
    const usableMethods = resolveUsable2FAMethods(doc);

    if (!usableMethods.includes('PASSKEY') || !doc.passkeys || doc.passkeys.length === 0) {
      return NextResponse.json({ error: 'Passkey authentication is not enabled or configured for this account.' }, { status: 400 });
    }

    if (!doc.pendingWebAuthnChallenge) {
      return NextResponse.json({ error: 'No pending WebAuthn challenge found. Please retry authentication.' }, { status: 400 });
    }

    const credentialId = authResponse.id;
    const passkey = doc.passkeys.find((pk) => pk.id === credentialId);

    if (!passkey) {
      return NextResponse.json({ error: 'Unknown passkey credential.' }, { status: 400 });
    }

    const expectedChallenge = doc.pendingWebAuthnChallenge;
    const { expectedOrigins, expectedRPIDs } = resolveWebAuthnParams(request);

    const verification = await verifyAuthenticationResponse({
      response: authResponse,
      expectedChallenge,
      expectedOrigin: expectedOrigins,
      expectedRPID: expectedRPIDs,
      requireUserVerification: false,
      credential: {
        id: passkey.id,
        publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')),
        counter: Number(passkey.counter || 0),
        ...(Array.isArray(passkey.transports) && passkey.transports.length > 0
          ? { transports: passkey.transports as AuthenticatorTransportFuture[] }
          : {}),
      },
    });

    if (!verification.verified || !verification.authenticationInfo) {
      await logAdminAudit({
        request,
        email,
        action: 'auth.login_failed',
        status: 'failed',
        details: { method: 'PASSKEY', reason: 'verification_failed' },
      }).catch(() => {});
      return NextResponse.json({ error: 'Passkey verification failed.' }, { status: 401 });
    }

    // Update counter and lastUsedAt
    const updatedPasskeys = doc.passkeys.map((pk) => {
      if (pk.id === credentialId) {
        return {
          ...pk,
          counter: verification.authenticationInfo.newCounter,
          lastUsedAt: Date.now(),
        };
      }
      return pk;
    });

    await saveAdminSecurityDoc(uid, {
      passkeys: updatedPasskeys,
      pendingWebAuthnChallenge: '',
    });

    // Passkey verified! Issue strict Admin session cookie (2h max + 15m server-side idle)
    const sessionCookie = await getAdminAuth().createSessionCookie(idToken, {
      expiresIn: ADMIN_SESSION_MAX_AGE_MS,
    });

    const response = NextResponse.json(
      {
        success: true,
        user: {
          uid: decodedIdToken.uid,
          email,
          name: decodedIdToken.name || 'Admin',
          picture: decodedIdToken.picture || '',
        },
      },
      { status: 200 }
    );

    attachAdminSessionCookies(response, sessionCookie, decodedIdToken.uid);
    await logAdminAudit({
      request,
      email,
      action: 'auth.login_success',
      status: 'success',
      details: { method: 'PASSKEY', passkeyName: passkey.name || 'Device Passkey' },
    }).catch(() => {});
    return response;
  } catch (error) {
    console.error('Passkey login-verify error:', error);
    return NextResponse.json({ error: 'Passkey authentication failed. Please try again.' }, { status: 500 });
  }
}
