import type { NextRequest } from 'next/server';

export interface WebAuthnParams {
  rpID: string;
  expectedRPIDs: string[];
  expectedOrigins: string[];
  rpName: string;
}

function cleanEnv(raw?: string): string {
  let val = (raw || '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

/**
 * Resolves WebAuthn rpID and expected origins reliably across Vercel proxy,
 * custom domains (apex + www), and localhost development.
 */
export function resolveWebAuthnParams(request: NextRequest): WebAuthnParams {
  const originHeader = (request.headers.get('origin') || '').trim().replace(/\/$/, '');
  const fwdHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '')
    .split(',')[0]
    .trim();
  const fwdProto =
    (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim() ||
    (fwdHost.startsWith('localhost') || fwdHost.startsWith('127.') ? 'http' : 'https');

  const derivedOrigin =
    /^https?:\/\/[^/]+$/i.test(originHeader)
      ? originHeader
      : fwdHost
      ? `${fwdProto}://${fwdHost}`
      : request.nextUrl.origin;

  let derivedHostname = request.nextUrl.hostname;
  try {
    derivedHostname = new URL(derivedOrigin).hostname;
  } catch {
    if (fwdHost) {
      derivedHostname = fwdHost.split(':')[0];
    }
  }

  const envRpId = cleanEnv(process.env.WEBAUTHN_RP_ID);
  const envOrigin = cleanEnv(process.env.WEBAUTHN_ORIGIN).replace(/\/$/, '');

  // Prefer env rpID only if it matches the active hostname suffix; otherwise use active hostname
  const isEnvRpIdCompatible =
    Boolean(envRpId) &&
    (derivedHostname === envRpId || derivedHostname.endsWith(`.${envRpId}`));

  const rpID = isEnvRpIdCompatible ? envRpId : derivedHostname;

  const rpIdSet = new Set<string>([rpID, derivedHostname]);
  if (envRpId) rpIdSet.add(envRpId);
  if (derivedHostname.startsWith('www.')) {
    rpIdSet.add(derivedHostname.slice(4));
  }

  const originSet = new Set<string>([derivedOrigin]);
  if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
    originSet.add(envOrigin);
  }
  if (derivedOrigin.includes('://www.')) {
    originSet.add(derivedOrigin.replace('://www.', '://'));
  } else if (/^https:\/\/[^/]+$/i.test(derivedOrigin) && !derivedHostname.startsWith('localhost')) {
    originSet.add(derivedOrigin.replace('://', '://www.'));
  }

  return {
    rpID,
    expectedRPIDs: Array.from(rpIdSet).filter(Boolean),
    expectedOrigins: Array.from(originSet).filter(Boolean),
    rpName: cleanEnv(process.env.WEBAUTHN_RP_NAME) || 'Admin Security Portal',
  };
}
