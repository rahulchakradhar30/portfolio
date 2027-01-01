"use client";

import React, { useCallback, useEffect, useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import {
  Check,
  Cloud,
  KeyRound,
  Lock,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";

type SubSection = "instant" | "vercel";

interface InstantSecretItem {
  key: "GROQ_API_KEY" | "EMAIL_PASS" | "EMAIL_USER";
  source: "firestore" | "env" | "missing";
  masked: string;
  updatedAt?: string;
  updatedBy?: string;
}

interface VercelEnvItem {
  id: string;
  key: string;
  type: string;
  target: string[];
  updatedAt?: string;
}

const INSTANT_META: Record<
  InstantSecretItem["key"],
  { label: string; placeholder: string }
> = {
  GROQ_API_KEY: {
    label: "Groq API Key",
    placeholder: "gsk_...",
  },
  EMAIL_PASS: {
    label: "Gmail App Password",
    placeholder: "xxxx xxxx xxxx xxxx",
  },
  EMAIL_USER: {
    label: "Gmail Address",
    placeholder: "you@gmail.com",
  },
};

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function SecretsTab() {
  // Vault Gate state
  const [vaultChecking, setVaultChecking] = useState(true);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [vaultMethods, setVaultMethods] = useState<string[]>([]);
  const [vaultExpMs, setVaultExpMs] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [unlocking, setUnlocking] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [vaultError, setVaultError] = useState<string | null>(null);

  // Content state
  const [section, setSection] = useState<SubSection>("instant");
  const [encryptionReady, setEncryptionReady] = useState(true);
  const [instantSecrets, setInstantSecrets] = useState<InstantSecretItem[]>([]);
  const [instantLoading, setInstantLoading] = useState(false);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const [vercelConfigured, setVercelConfigured] = useState(false);
  const [vercelHasToken, setVercelHasToken] = useState(false);
  const [vercelHasProjectId, setVercelHasProjectId] = useState(false);
  const [vercelEnvs, setVercelEnvs] = useState<VercelEnvItem[]>([]);
  const [vercelLoading, setVercelLoading] = useState(false);
  const [vKey, setVKey] = useState("");
  const [vVal, setVVal] = useState("");
  const [vTargets, setVTargets] = useState<string[]>(["production"]);
  const [vSaving, setVSaving] = useState(false);
  const [redeploying, setRedeploying] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  };

  const lockLocal = useCallback((msg?: string) => {
    setVaultUnlocked(false);
    setVaultExpMs(null);
    setRemainingSec(0);
    setInstantSecrets([]);
    setVercelEnvs([]);
    if (msg) setVaultError(msg);
  }, []);

  const checkVault = useCallback(async () => {
    setVaultChecking(true);
    try {
      const res = await fetch("/api/admin/secrets/vault", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.success) {
        setVaultMethods(Array.isArray(json.usableMethods) ? json.usableMethods : []);
        if (json.unlocked && typeof json.remainingSec === "number") {
          setVaultUnlocked(true);
          setVaultExpMs(Date.now() + json.remainingSec * 1000);
          setRemainingSec(json.remainingSec);
        } else {
          setVaultUnlocked(false);
          setVaultExpMs(null);
          setRemainingSec(0);
        }
      }
    } catch {
      setVaultError("Unable to check vault status.");
    } finally {
      setVaultChecking(false);
    }
  }, []);

  useEffect(() => {
    checkVault();
  }, [checkVault]);

  // Live 10-minute auto-lock countdown
  useEffect(() => {
    if (!vaultUnlocked || !vaultExpMs) return;
    const tick = () => {
      const left = Math.max(0, Math.floor((vaultExpMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        lockLocal("Vault session expired. Please verify again.");
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [vaultUnlocked, vaultExpMs, lockLocal]);

  const loadInstant = useCallback(async () => {
    setInstantLoading(true);
    try {
      const res = await fetch("/api/admin/secrets/instant", { cache: "no-store" });
      const json = await res.json();
      if (res.status === 403 && json.code === "VAULT_LOCKED") {
        lockLocal("Vault locked. Verify again to continue.");
        return;
      }
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to load runtime keys.");
        return;
      }
      setEncryptionReady(Boolean(json.encryptionReady));
      setInstantSecrets(Array.isArray(json.secrets) ? json.secrets : []);
    } catch {
      setError("Network error while loading runtime keys.");
    } finally {
      setInstantLoading(false);
    }
  }, [lockLocal]);

  const loadVercel = useCallback(async () => {
    setVercelLoading(true);
    try {
      const res = await fetch("/api/admin/secrets/vercel", { cache: "no-store" });
      const json = await res.json();
      if (res.status === 403 && json.code === "VAULT_LOCKED") {
        lockLocal("Vault locked. Verify again to continue.");
        return;
      }
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to load Vercel environment variables.");
        return;
      }
      setVercelConfigured(Boolean(json.configured));
      setVercelHasToken(Boolean(json.hasToken));
      setVercelHasProjectId(Boolean(json.hasProjectId));
      setVercelEnvs(Array.isArray(json.envs) ? json.envs : []);
    } catch {
      setError("Network error while contacting Vercel API.");
    } finally {
      setVercelLoading(false);
    }
  }, [lockLocal]);

  useEffect(() => {
    if (vaultUnlocked) {
      loadInstant();
      loadVercel();
    }
  }, [vaultUnlocked, loadInstant, loadVercel]);

  const handleUnlockTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = totpCode.replace(/\s+/g, "").trim();
    if (!/^\d{6}$/.test(code)) {
      setVaultError("Enter a valid 6-digit Authenticator code.");
      return;
    }
    setUnlocking(true);
    setVaultError(null);
    try {
      const res = await fetch("/api/admin/secrets/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "totp", code }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setVaultError(json.error || "Verification failed.");
        return;
      }
      setTotpCode("");
      await checkVault();
    } catch {
      setVaultError("Network error during verification.");
    } finally {
      setUnlocking(false);
    }
  };

  const handleUnlockPasskey = async () => {
    setUnlocking(true);
    setVaultError(null);
    try {
      const optRes = await fetch("/api/admin/secrets/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "passkey_options" }),
      });
      const optJson = await optRes.json();
      if (!optRes.ok || !optJson.success || !optJson.options) {
        setVaultError(optJson.error || "Could not start Passkey verification.");
        return;
      }

      const assertion = await startAuthentication({ optionsJSON: optJson.options });

      const verifyRes = await fetch("/api/admin/secrets/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "passkey_verify", authResponse: assertion }),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.success) {
        setVaultError(verifyJson.error || "Passkey verification failed.");
        return;
      }
      await checkVault();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Passkey prompt cancelled.";
      setVaultError(msg);
    } finally {
      setUnlocking(false);
    }
  };

  const handleManualLock = async () => {
    await fetch("/api/admin/secrets/vault", { method: "DELETE" }).catch(() => {});
    lockLocal();
  };

  const handleSaveInstant = async (key: InstantSecretItem["key"]) => {
    const value = (draftValues[key] || "").trim();
    if (!value) {
      setError(`Enter a value for ${INSTANT_META[key].label}.`);
      return;
    }
    setSavingKey(key);
    setError(null);
    try {
      const res = await fetch("/api/admin/secrets/instant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "VAULT_LOCKED") {
        lockLocal("Vault expired. Verify again to save.");
        return;
      }
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to rotate key.");
        return;
      }
      setInstantSecrets(json.secrets || []);
      setDraftValues((prev) => ({ ...prev, [key]: "" }));
      flash(`${INSTANT_META[key].label} rotated — active immediately`);
    } catch {
      setError("Network error while saving key.");
    } finally {
      setSavingKey(null);
    }
  };

  const handleRevertInstant = async (key: InstantSecretItem["key"]) => {
    setSavingKey(key);
    setError(null);
    try {
      const res = await fetch("/api/admin/secrets/instant", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "VAULT_LOCKED") {
        lockLocal("Vault expired. Verify again.");
        return;
      }
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to revert key.");
        return;
      }
      setInstantSecrets(json.secrets || []);
      flash(`${INSTANT_META[key].label} reverted to Vercel env`);
    } catch {
      setError("Network error while reverting key.");
    } finally {
      setSavingKey(null);
    }
  };

  const toggleTarget = (t: string) => {
    setVTargets((prev) =>
      prev.includes(t)
        ? prev.length > 1
          ? prev.filter((x) => x !== t)
          : prev
        : [...prev, t]
    );
  };

  const handleUpsertVercel = async () => {
    if (!vKey.trim() || !vVal.trim()) {
      setError("Enter both variable key and value.");
      return;
    }
    setVSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/secrets/vercel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: vKey.trim().toUpperCase(),
          value: vVal,
          target: vTargets,
          type: "encrypted",
        }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "VAULT_LOCKED") {
        lockLocal("Vault expired. Verify again.");
        return;
      }
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to save Vercel variable.");
        return;
      }
      setVKey("");
      setVVal("");
      await loadVercel();
      flash(`${json.key} updated in Vercel. Redeploy to apply.`);
    } catch {
      setError("Network error while updating Vercel variable.");
    } finally {
      setVSaving(false);
    }
  };

  const handleRedeploy = async () => {
    if (!window.confirm("Trigger a fresh production redeploy on Vercel?")) return;
    setRedeploying(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/secrets/vercel", { method: "PUT" });
      const json = await res.json();
      if (res.status === 403 && json.code === "VAULT_LOCKED") {
        lockLocal("Vault expired. Verify again.");
        return;
      }
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to trigger redeploy.");
        return;
      }
      flash("Production redeploy triggered on Vercel");
    } catch {
      setError("Network error while triggering redeploy.");
    } finally {
      setRedeploying(false);
    }
  };

  // ── LOCKED VAULT GATE ────────────────────────────────────────────────────
  if (vaultChecking) {
    return (
      <div className="py-16 text-center text-sm font-bold text-[var(--foreground)]/60">
        Checking vault status...
      </div>
    );
  }

  if (!vaultUnlocked) {
    const hasPasskey = vaultMethods.includes("PASSKEY");
    const hasTotp = vaultMethods.includes("TOTP");

    return (
      <div className="space-y-6">
        <div className="border-b border-[var(--foreground)]/12 pb-4">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--foreground)]">
            Secrets & Env
          </h1>
        </div>

        <div className="mx-auto max-w-md border border-[var(--foreground)]/20 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border border-[#111111] bg-[#FFD83D] shrink-0">
              <Lock className="h-5 w-5 text-[#111111]" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight">Vault Locked</h2>
              <p className="text-xs text-[var(--foreground)]/60">
                10-minute IP & device-bound step-up session
              </p>
            </div>
          </div>

          {vaultError && (
            <div className="flex items-start gap-2 border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-600">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{vaultError}</span>
            </div>
          )}

          {hasPasskey && (
            <button
              type="button"
              disabled={unlocking}
              onClick={handleUnlockPasskey}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#111111] px-4 py-3 text-xs font-black uppercase tracking-wider text-white cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {unlocking ? "Verifying..." : "Unlock with Passkey"}
            </button>
          )}

          {hasPasskey && hasTotp && (
            <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-[var(--foreground)]/40">
              <span className="h-px flex-1 bg-[var(--foreground)]/12" />
              or
              <span className="h-px flex-1 bg-[var(--foreground)]/12" />
            </div>
          )}

          {hasTotp && (
            <form onSubmit={handleUnlockTotp} className="space-y-3">
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--foreground)]/65">
                <Smartphone className="h-3.5 w-3.5" />
                Authenticator Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="w-full border border-[var(--foreground)]/20 px-3 py-2.5 text-center font-mono text-lg font-bold tracking-[0.35em] outline-none focus:border-[#2457FF]"
              />
              <button
                type="submit"
                disabled={unlocking || totpCode.length !== 6}
                className="w-full border border-[#111111] bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#111111] hover:bg-[#FFD83D] cursor-pointer disabled:opacity-45"
              >
                {unlocking ? "Verifying..." : "Unlock with Authenticator"}
              </button>
            </form>
          )}

          {!hasPasskey && !hasTotp && (
            <div className="border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs font-medium text-amber-900">
              Register a <strong>Passkey</strong> or enable{" "}
              <strong>Google Authenticator (TOTP)</strong> in Admin → Settings before
              unlocking Secrets & Env.
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── UNLOCKED VAULT WORKSPACE ─────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header with live Vault countdown & manual lock */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--foreground)]/12 pb-4">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--foreground)]">
          Secrets & Env
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            {formatCountdown(remainingSec)}
          </span>
          <button
            type="button"
            onClick={handleManualLock}
            className="inline-flex items-center gap-1.5 border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-700 cursor-pointer hover:bg-red-500/20"
          >
            <Lock className="h-3.5 w-3.5" />
            Lock Vault
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              if (section === "instant") loadInstant();
              else loadVercel();
            }}
            className="inline-flex items-center gap-1.5 border border-[var(--foreground)]/20 px-3 py-1.5 text-xs font-bold uppercase tracking-wider hover:bg-[var(--foreground)]/5 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                instantLoading || vercelLoading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Subsection Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--foreground)]/12 pb-4">
        <button
          type="button"
          onClick={() => {
            setSection("instant");
            setError(null);
          }}
          className={[
            "inline-flex items-center gap-2 border px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors",
            section === "instant"
              ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
              : "border-[var(--foreground)]/20 hover:bg-[var(--foreground)]/5",
          ].join(" ")}
        >
          <Zap className="h-3.5 w-3.5" />
          Instant Runtime Keys
        </button>
        <button
          type="button"
          onClick={() => {
            setSection("vercel");
            setError(null);
          }}
          className={[
            "inline-flex items-center gap-2 border px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors",
            section === "vercel"
              ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
              : "border-[var(--foreground)]/20 hover:bg-[var(--foreground)]/5",
          ].join(" ")}
        >
          <Cloud className="h-3.5 w-3.5" />
          Full Control (Vercel Env)
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <Check className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {error && (
        <div className="border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-bold text-red-600">
          {error}
        </div>
      )}

      {/* SUBSECTION 1: INSTANT RUNTIME KEYS */}
      {section === "instant" && (
        <div className="space-y-4">
          {!encryptionReady && (
            <div className="border border-amber-500/50 bg-amber-500/10 p-4 text-xs font-medium text-amber-900">
              Add <code className="font-mono font-bold">CONFIG_ENCRYPTION_KEY</code> in
              Vercel Environment Variables (at least 8 characters) to enable encrypted
              instant rotation.
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {instantSecrets.map((item) => {
              const meta = INSTANT_META[item.key];
              const badgeCls =
                item.source === "firestore"
                  ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/40"
                  : item.source === "env"
                  ? "bg-blue-500/15 text-blue-700 border-blue-500/40"
                  : "bg-red-500/15 text-red-600 border-red-500/40";
              const badgeLabel =
                item.source === "firestore"
                  ? "INSTANT OVERRIDE"
                  : item.source === "env"
                  ? "VERCEL ENV"
                  : "NOT SET";

              return (
                <div
                  key={item.key}
                  className="border border-[var(--foreground)]/15 bg-white p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-[var(--foreground)]/60" />
                        <span className="text-sm font-black">{meta.label}</span>
                      </div>
                      <code className="mt-0.5 block font-mono text-[11px] text-[var(--foreground)]/55">
                        {item.key}
                      </code>
                    </div>
                    <span
                      className={`border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${badgeCls}`}
                    >
                      {badgeLabel}
                    </span>
                  </div>

                  {item.masked && (
                    <div className="flex items-center gap-2 text-xs font-mono bg-[#FAFAFA] border border-[var(--foreground)]/10 px-3 py-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Active: {item.masked}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={draftValues[item.key] || ""}
                      onChange={(e) =>
                        setDraftValues((prev) => ({
                          ...prev,
                          [item.key]: e.target.value,
                        }))
                      }
                      placeholder={meta.placeholder}
                      className="flex-1 border border-[var(--foreground)]/20 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-[#2457FF]"
                    />
                    <button
                      type="button"
                      disabled={savingKey === item.key || !encryptionReady}
                      onClick={() => handleSaveInstant(item.key)}
                      className="bg-[#111111] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white cursor-pointer disabled:opacity-45 shrink-0"
                    >
                      {savingKey === item.key ? "Saving..." : "Rotate"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[var(--foreground)]/55">
                    <span>
                      {item.updatedAt
                        ? `Updated ${new Date(item.updatedAt).toLocaleString()}`
                        : "AES-256-GCM encrypted at rest"}
                    </span>
                    {item.source === "firestore" && (
                      <button
                        type="button"
                        disabled={savingKey === item.key}
                        onClick={() => handleRevertInstant(item.key)}
                        className="inline-flex items-center gap-1 font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Revert
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBSECTION 2: FULL CONTROL (VERCEL ENV API) */}
      {section === "vercel" && (
        <div className="space-y-5">
          {!vercelConfigured ? (
            <div className="border border-[var(--foreground)]/18 bg-white p-5 sm:p-6 space-y-3">
              <h2 className="text-sm font-black uppercase tracking-wider">
                One-Time Vercel Connection
              </h2>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between border border-[var(--foreground)]/10 px-3 py-2">
                  <span>VERCEL_TOKEN</span>
                  <span
                    className={
                      vercelHasToken ? "text-emerald-600 font-bold" : "text-red-500 font-bold"
                    }
                  >
                    {vercelHasToken ? "SET" : "MISSING"}
                  </span>
                </div>
                <div className="flex items-center justify-between border border-[var(--foreground)]/10 px-3 py-2">
                  <span>VERCEL_PROJECT_ID</span>
                  <span
                    className={
                      vercelHasProjectId ? "text-emerald-600 font-bold" : "text-red-500 font-bold"
                    }
                  >
                    {vercelHasProjectId ? "SET" : "MISSING"}
                  </span>
                </div>
                <div className="flex items-center justify-between border border-[var(--foreground)]/10 px-3 py-2">
                  <span>VERCEL_TEAM_ID</span>
                  <span className="text-[var(--foreground)]/50">OPTIONAL</span>
                </div>
              </div>
              <p className="text-xs text-[var(--foreground)]/65">
                Create a project-scoped token in Vercel → Account Settings → Tokens, add
                those env vars in Vercel once, and redeploy.
              </p>
            </div>
          ) : (
            <>
              <div className="border border-[var(--foreground)]/15 bg-white p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider">
                    Add / Rotate Variable
                  </span>
                  <button
                    type="button"
                    disabled={redeploying}
                    onClick={handleRedeploy}
                    className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#FFD83D] px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#111111] cursor-pointer disabled:opacity-50"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    {redeploying ? "Deploying..." : "Trigger Redeploy"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={vKey}
                    onChange={(e) => setVKey(e.target.value.toUpperCase())}
                    placeholder="VARIABLE_NAME"
                    className="border border-[var(--foreground)]/20 px-3 py-2 text-sm font-mono outline-none focus:border-[#2457FF]"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={vVal}
                    onChange={(e) => setVVal(e.target.value)}
                    placeholder="New secret value"
                    className="border border-[var(--foreground)]/20 px-3 py-2 text-sm font-mono outline-none focus:border-[#2457FF]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {["production", "preview", "development"].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleTarget(t)}
                        className={[
                          "border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider cursor-pointer",
                          vTargets.includes(t)
                            ? "border-[#111111] bg-[#111111] text-white"
                            : "border-[var(--foreground)]/20",
                        ].join(" ")}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={vSaving}
                    onClick={handleUpsertVercel}
                    className="bg-[#2457FF] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white cursor-pointer disabled:opacity-50"
                  >
                    {vSaving ? "Saving..." : "Save to Vercel"}
                  </button>
                </div>
              </div>

              <div className="border border-[var(--foreground)]/15 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--foreground)]/12 bg-[#FAFAFA] text-[10px] uppercase tracking-wider text-[var(--foreground)]/60">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">Key</th>
                      <th className="px-4 py-2.5 font-bold">Targets</th>
                      <th className="px-4 py-2.5 font-bold">Value</th>
                      <th className="px-4 py-2.5 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vercelEnvs.map((e) => (
                      <tr
                        key={e.id}
                        className="border-b border-[var(--foreground)]/8 last:border-b-0"
                      >
                        <td className="px-4 py-2.5 font-mono font-bold">{e.key}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {e.target.map((t) => (
                              <span
                                key={t}
                                className="border border-[var(--foreground)]/15 px-1.5 py-0.5 text-[10px] uppercase"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[var(--foreground)]/45">
                          ••••••••
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setVKey(e.key);
                              setVTargets(e.target.length ? e.target : ["production"]);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="font-bold uppercase text-[#2457FF] hover:underline cursor-pointer"
                          >
                            Rotate
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
