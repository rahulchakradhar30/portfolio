import { NextRequest, NextResponse } from 'next/server';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { logAdminAudit } from '@/app/lib/adminAudit';
import { enforceRateLimit, getClientIp } from '@/app/lib/rateLimit';
import { assertVaultSession, fireVaultAlertEmail } from '@/app/lib/vaultSession';
import {
  INSTANT_SECRET_KEYS,
  type InstantSecretKey,
  deleteRuntimeSecret,
  getRuntimeSecretStatuses,
  isEncryptionReady,
  setRuntimeSecret,
} from '@/app/lib/runtimeSecrets';

export const dynamic = 'force-dynamic';

function isValidKey(val: unknown): val is InstantSecretKey {
  return (
    typeof val === 'string' &&
    (INSTANT_SECRET_KEYS as readonly string[]).includes(val)
  );
}

export async function GET(request: NextRequest) {
  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const vault = assertVaultSession(request, auth.decoded.uid);
  if (!vault.ok) return vault.response;

  try {
    const secrets = await getRuntimeSecretStatuses();
    return NextResponse.json(
      {
        success: true,
        encryptionReady: isEncryptionReady(),
        secrets,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API] GET /api/admin/secrets/instant failed:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to inspect runtime secrets.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const limit = enforceRateLimit({
    request,
    scope: 'admin-secrets-instant',
    max: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const vault = assertVaultSession(request, auth.decoded.uid);
  if (!vault.ok) return vault.response;

  if (!isEncryptionReady()) {
    return NextResponse.json(
      {
        success: false,
        error:
          'CONFIG_ENCRYPTION_KEY (or SESSION_SECRET) is not set on the server. Add CONFIG_ENCRYPTION_KEY in Vercel first.',
      },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as { key?: unknown; value?: unknown };
    if (!isValidKey(body.key)) {
      return NextResponse.json(
        { success: false, error: 'Unsupported secret key.' },
        { status: 400 }
      );
    }

    const value = typeof body.value === 'string' ? body.value : '';
    if (!value.trim()) {
      return NextResponse.json(
        { success: false, error: 'Secret value cannot be empty.' },
        { status: 400 }
      );
    }

    const adminEmail = auth.decoded.email || 'admin';
    await setRuntimeSecret(body.key, value, adminEmail);

    await logAdminAudit({
      request,
      email: adminEmail,
      action: 'secrets.instant_update',
      details: { key: body.key }, // Never log the secret value itself
    });

    fireVaultAlertEmail({
      to: adminEmail,
      event: 'rotated',
      detail: `Instant runtime key rotated: ${body.key}`,
      ip: getClientIp(request),
    });

    const secrets = await getRuntimeSecretStatuses();
    return NextResponse.json({ success: true, secrets }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save runtime secret.';
    console.error('[API] POST /api/admin/secrets/instant failed:', msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const limit = enforceRateLimit({
    request,
    scope: 'admin-secrets-instant-del',
    max: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const vault = assertVaultSession(request, auth.decoded.uid);
  if (!vault.ok) return vault.response;

  try {
    const body = (await request.json()) as { key?: unknown };
    if (!isValidKey(body.key)) {
      return NextResponse.json(
        { success: false, error: 'Unsupported secret key.' },
        { status: 400 }
      );
    }

    await deleteRuntimeSecret(body.key);

    await logAdminAudit({
      request,
      email: auth.decoded.email || 'admin',
      action: 'secrets.instant_revert',
      details: { key: body.key },
    });

    const secrets = await getRuntimeSecretStatuses();
    return NextResponse.json({ success: true, secrets }, { status: 200 });
  } catch (err) {
    console.error('[API] DELETE /api/admin/secrets/instant failed:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to revert secret.' },
      { status: 500 }
    );
  }
}
