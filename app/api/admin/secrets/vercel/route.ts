import { NextRequest, NextResponse } from 'next/server';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { logAdminAudit } from '@/app/lib/adminAudit';
import { enforceRateLimit, getClientIp } from '@/app/lib/rateLimit';
import { assertVaultSession, fireVaultAlertEmail } from '@/app/lib/vaultSession';

export const dynamic = 'force-dynamic';

function getVercelConfig() {
  const token = (process.env.VERCEL_TOKEN || '').trim();
  const projectId = (process.env.VERCEL_PROJECT_ID || '').trim();
  const teamId = (process.env.VERCEL_TEAM_ID || '').trim();
  return {
    token,
    projectId,
    teamId,
    configured: Boolean(token && projectId),
  };
}

function teamQuery(teamId: string): string {
  return teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
}

function teamAmp(teamId: string): string {
  return teamId ? `&teamId=${encodeURIComponent(teamId)}` : '';
}

export async function GET(request: NextRequest) {
  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const vault = assertVaultSession(request, auth.decoded.uid);
  if (!vault.ok) return vault.response;

  const cfg = getVercelConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        success: true,
        configured: false,
        hasToken: Boolean(cfg.token),
        hasProjectId: Boolean(cfg.projectId),
        envs: [],
      },
      { status: 200 }
    );
  }

  try {
    const res = await fetch(
      `https://api.vercel.com/v9/projects/${encodeURIComponent(cfg.projectId)}/env${teamQuery(cfg.teamId)}`,
      {
        headers: { Authorization: `Bearer ${cfg.token}` },
        cache: 'no-store',
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          success: false,
          configured: true,
          error: data?.error?.message || `Vercel API error (HTTP ${res.status})`,
        },
        { status: res.status }
      );
    }

    // Never expose raw env values back to the client browser
    const envs = Array.isArray(data.envs)
      ? data.envs.map((e: Record<string, unknown>) => ({
          id: String(e.id || ''),
          key: String(e.key || ''),
          type: String(e.type || 'encrypted'),
          target: Array.isArray(e.target) ? e.target.map(String) : ['production'],
          updatedAt: e.updatedAt ? new Date(Number(e.updatedAt)).toISOString() : undefined,
        }))
      : [];

    return NextResponse.json(
      {
        success: true,
        configured: true,
        envs,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API] GET /api/admin/secrets/vercel failed:', err);
    return NextResponse.json(
      { success: false, configured: true, error: 'Failed to reach Vercel API.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const limit = enforceRateLimit({
    request,
    scope: 'admin-secrets-vercel',
    max: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const vault = assertVaultSession(request, auth.decoded.uid);
  if (!vault.ok) return vault.response;

  const cfg = getVercelConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        success: false,
        error: 'VERCEL_TOKEN and VERCEL_PROJECT_ID must be set in Vercel first.',
      },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      key?: string;
      value?: string;
      target?: string[];
      type?: 'encrypted' | 'sensitive' | 'plain';
    };

    const key = String(body.key || '').trim().toUpperCase();
    const value = String(body.value || '');
    const target =
      Array.isArray(body.target) && body.target.length > 0
        ? body.target.filter((t) => ['production', 'preview', 'development'].includes(t))
        : ['production'];

    if (!/^[A-Z][A-Z0-9_]*$/.test(key)) {
      return NextResponse.json(
        { success: false, error: 'Invalid environment variable name.' },
        { status: 400 }
      );
    }
    if (!value.trim()) {
      return NextResponse.json(
        { success: false, error: 'Value cannot be empty.' },
        { status: 400 }
      );
    }

    const res = await fetch(
      `https://api.vercel.com/v10/projects/${encodeURIComponent(cfg.projectId)}/env?upsert=true${teamAmp(cfg.teamId)}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key,
          value,
          type: body.type || 'encrypted',
          target,
        }),
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          success: false,
          error: data?.error?.message || `Vercel API error (HTTP ${res.status})`,
        },
        { status: res.status }
      );
    }

    await logAdminAudit({
      request,
      email: auth.decoded.email || 'admin',
      action: 'secrets.vercel_upsert',
      details: { key, target }, // Never log secret value
    });

    fireVaultAlertEmail({
      to: auth.decoded.email || '',
      event: 'rotated',
      detail: `Vercel env var updated: ${key} (${target.join(', ')})`,
      ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, key, target }, { status: 200 });
  } catch (err) {
    console.error('[API] POST /api/admin/secrets/vercel failed:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to update Vercel environment variable.' },
      { status: 500 }
    );
  }
}

// PUT - Trigger a fresh production redeploy via Vercel API
export async function PUT(request: NextRequest) {
  const limit = enforceRateLimit({
    request,
    scope: 'admin-secrets-redeploy',
    max: 5,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  const vault = assertVaultSession(request, auth.decoded.uid);
  if (!vault.ok) return vault.response;

  const cfg = getVercelConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        success: false,
        error: 'VERCEL_TOKEN and VERCEL_PROJECT_ID must be set in Vercel first.',
      },
      { status: 400 }
    );
  }

  try {
    // Look up latest production deployment to clone/redeploy
    const listRes = await fetch(
      `https://api.vercel.com/v6/deployments?projectId=${encodeURIComponent(cfg.projectId)}&target=production&limit=1${teamAmp(cfg.teamId)}`,
      {
        headers: { Authorization: `Bearer ${cfg.token}` },
        cache: 'no-store',
      }
    );
    const listData = await listRes.json().catch(() => ({}));
    const latest = Array.isArray(listData.deployments) ? listData.deployments[0] : null;
    if (!latest?.uid || !latest?.name) {
      return NextResponse.json(
        { success: false, error: 'No existing production deployment found to redeploy.' },
        { status: 404 }
      );
    }

    const deployRes = await fetch(
      `https://api.vercel.com/v13/deployments${teamQuery(cfg.teamId)}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: latest.name,
          deploymentId: latest.uid,
          target: 'production',
        }),
      }
    );
    const deployData = await deployRes.json().catch(() => ({}));
    if (!deployRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: deployData?.error?.message || `Redeploy failed (HTTP ${deployRes.status})`,
        },
        { status: deployRes.status }
      );
    }

    await logAdminAudit({
      request,
      email: auth.decoded.email || 'admin',
      action: 'secrets.vercel_redeploy',
      details: { deploymentId: deployData.id || '' },
    });

    return NextResponse.json(
      {
        success: true,
        deploymentId: deployData.id,
        url: deployData.url ? `https://${deployData.url}` : undefined,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API] PUT /api/admin/secrets/vercel failed:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to trigger Vercel redeploy.' },
      { status: 500 }
    );
  }
}
