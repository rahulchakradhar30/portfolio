import crypto from 'crypto';
import { getAdminDb } from './firebaseAdmin';

export const INSTANT_SECRET_KEYS = [
  'GROQ_API_KEY',
  'EMAIL_PASS',
  'EMAIL_USER',
] as const;

export type InstantSecretKey = (typeof INSTANT_SECRET_KEYS)[number];

interface EncryptedPayload {
  iv: string;
  tag: string;
  data: string;
  updatedAt: string;
  updatedBy?: string;
}

const DOC_COLLECTION = 'system_secrets';
const DOC_ID = 'runtime_keys';
const CACHE_TTL_MS = 30_000;

let cachedOverrides: Partial<Record<InstantSecretKey, string>> | null = null;
let cacheExpiresAt = 0;

export function getEncryptionMasterSource(): string {
  return (
    process.env.CONFIG_ENCRYPTION_KEY ||
    process.env.SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    ''
  ).trim();
}

export function isEncryptionReady(): boolean {
  return getEncryptionMasterSource().length >= 8;
}

function getDerivedKey(): Buffer {
  const source = getEncryptionMasterSource();
  if (source.length < 8) {
    throw new Error(
      'CONFIG_ENCRYPTION_KEY (or SESSION_SECRET) is missing on the server. Add CONFIG_ENCRYPTION_KEY in Vercel first.'
    );
  }
  return crypto.createHash('sha256').update(source).digest();
}

function encryptValue(plain: string): { iv: string; tag: string; data: string } {
  const key = getDerivedKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  };
}

function decryptValue(payload: EncryptedPayload): string | null {
  try {
    const key = getDerivedKey();
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(payload.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.data, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function cleanSecretValue(raw: string | undefined, stripSpaces = false): string {
  let val = (raw || '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return stripSpaces ? val.replace(/\s+/g, '') : val;
}

export function maskSecret(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    const [user, domain] = trimmed.split('@');
    return `${user.slice(0, 2)}••••@${domain}`;
  }
  if (trimmed.length <= 4) return '••••';
  return `••••••${trimmed.slice(-4)}`;
}

export function invalidateRuntimeSecretsCache(): void {
  cachedOverrides = null;
  cacheExpiresAt = 0;
}

export async function getAllRuntimeOverrides(): Promise<
  Partial<Record<InstantSecretKey, string>>
> {
  const now = Date.now();
  if (cachedOverrides && now < cacheExpiresAt) {
    return cachedOverrides;
  }

  const out: Partial<Record<InstantSecretKey, string>> = {};
  if (!isEncryptionReady()) {
    cachedOverrides = out;
    cacheExpiresAt = now + CACHE_TTL_MS;
    return out;
  }

  try {
    const db = getAdminDb();
    const snap = await db.collection(DOC_COLLECTION).doc(DOC_ID).get();
    if (snap.exists) {
      const raw = (snap.data() || {}) as Record<string, EncryptedPayload>;
      for (const k of INSTANT_SECRET_KEYS) {
        const entry = raw[k];
        if (entry && entry.iv && entry.tag && entry.data) {
          const decrypted = decryptValue(entry);
          if (decrypted) {
            out[k] = decrypted;
          }
        }
      }
    }
  } catch (err) {
    console.warn('[runtimeSecrets] Failed to load overrides:', err);
  }

  cachedOverrides = out;
  cacheExpiresAt = now + CACHE_TTL_MS;
  return out;
}

export async function resolveRuntimeSecret(
  key: InstantSecretKey,
  stripSpaces = false
): Promise<string> {
  const overrides = await getAllRuntimeOverrides();
  const overrideVal = overrides[key];
  if (overrideVal && overrideVal.trim()) {
    return cleanSecretValue(overrideVal, stripSpaces);
  }
  return cleanSecretValue(process.env[key], stripSpaces);
}

export async function setRuntimeSecret(
  key: InstantSecretKey,
  plainValue: string,
  updatedBy: string
): Promise<void> {
  const stripSpaces = key === 'GROQ_API_KEY' || key === 'EMAIL_PASS';
  const cleaned = cleanSecretValue(plainValue, stripSpaces);
  if (!cleaned) {
    throw new Error('Secret value cannot be empty.');
  }

  const enc = encryptValue(cleaned);
  const db = getAdminDb();
  await db
    .collection(DOC_COLLECTION)
    .doc(DOC_ID)
    .set(
      {
        [key]: {
          ...enc,
          updatedAt: new Date().toISOString(),
          updatedBy,
        },
      },
      { merge: true }
    );
  invalidateRuntimeSecretsCache();
}

export async function deleteRuntimeSecret(key: InstantSecretKey): Promise<void> {
  const db = getAdminDb();
  const { FieldValue } = await import('firebase-admin/firestore');
  await db
    .collection(DOC_COLLECTION)
    .doc(DOC_ID)
    .set({ [key]: FieldValue.delete() }, { merge: true });
  invalidateRuntimeSecretsCache();
}

export interface SecretStatusSummary {
  key: InstantSecretKey;
  source: 'firestore' | 'env' | 'missing';
  masked: string;
  updatedAt?: string;
  updatedBy?: string;
}

export async function getRuntimeSecretStatuses(): Promise<SecretStatusSummary[]> {
  const overrides = await getAllRuntimeOverrides();
  const meta: Partial<Record<InstantSecretKey, { updatedAt?: string; updatedBy?: string }>> =
    {};

  try {
    const db = getAdminDb();
    const snap = await db.collection(DOC_COLLECTION).doc(DOC_ID).get();
    if (snap.exists) {
      const raw = (snap.data() || {}) as Record<string, EncryptedPayload>;
      for (const k of INSTANT_SECRET_KEYS) {
        if (raw[k]) {
          meta[k] = {
            updatedAt: raw[k].updatedAt,
            updatedBy: raw[k].updatedBy,
          };
        }
      }
    }
  } catch {
    // ignore metadata read errors
  }

  return INSTANT_SECRET_KEYS.map((key) => {
    const override = overrides[key];
    if (override) {
      return {
        key,
        source: 'firestore' as const,
        masked: maskSecret(override),
        updatedAt: meta[key]?.updatedAt,
        updatedBy: meta[key]?.updatedBy,
      };
    }

    const envRaw = cleanSecretValue(
      process.env[key],
      key === 'GROQ_API_KEY' || key === 'EMAIL_PASS'
    );
    if (envRaw && !envRaw.includes('[SENSITIVE]')) {
      return {
        key,
        source: 'env' as const,
        masked: maskSecret(envRaw),
      };
    }

    return {
      key,
      source: 'missing' as const,
      masked: '',
    };
  });
}
