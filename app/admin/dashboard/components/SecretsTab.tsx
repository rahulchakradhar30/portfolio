"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Cloud,
  KeyRound,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldCheck,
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

export default function SecretsTab() {
  const [section, setSection] = useState<SubSection>("instant");

  // Instant runtime secrets state
  const [encryptionReady, setEncryptionReady] = useState(true);
  const [instantSecrets, setInstantSecrets] = useState<InstantSecretItem[]>([]);
  const [instantLoading, setInstantLoading] = useState(true);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Full Control Vercel state
  const [vercelConfigured, setVercelConfigured] = useState(false);
  const [vercelHasToken, setVercelHasToken] = useState(false);
  const [vercelHasProjectId, setVercelHasProjectId] = useState(false);
  const [vercelEnvs, setVercelEnvs] = useState<VercelEnvItem[]>([]);
  const [vercelLoading, setVercelLoading] = useState(true);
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

  const loadInstant = useCallback(async () => {
    setInstantLoading(true);
    try {
      const res = await fetch("/api/admin/secrets/instant", { cache: "no-store" });
      const json = await res.json();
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
  }, []);

  const loadVercel = useCallback(async () => {
    setVercelLoading(true);
    try {
      const res = await fetch("/api/admin/secrets/vercel", { cache: "no-store" });
      const json = await res.json();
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
  }, []);

  useEffect(() => {
    loadInstant();
    loadVercel();
  }, [loadInstant, loadVercel]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--foreground)]/12 pb-4">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--foreground)]">
          Secrets & Env
        </h1>
        <button
          type="button"
          onClick={() => {
            setError(null);
            if (section === "instant") loadInstant();
            else loadVercel();
          }}
          className="inline-flex items-center gap-1.5 border border-[var(--foreground)]/20 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:bg-[var(--foreground)]/5 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              instantLoading || vercelLoading ? "animate-spin" : ""
            }`}
          />
          Refresh
        </button>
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
                  <span className={vercelHasToken ? "text-emerald-600 font-bold" : "text-red-500 font-bold"}>
                    {vercelHasToken ? "SET" : "MISSING"}
                  </span>
                </div>
                <div className="flex items-center justify-between border border-[var(--foreground)]/10 px-3 py-2">
                  <span>VERCEL_PROJECT_ID</span>
                  <span className={vercelHasProjectId ? "text-emerald-600 font-bold" : "text-red-500 font-bold"}>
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
              {/* Upsert Form */}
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

              {/* Masked Variable List */}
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
