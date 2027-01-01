"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import type { AIProfile, AITone } from "@/app/lib/types";
import { DEFAULT_MERMAID_TOUR, normalizeMermaidTourConfig } from "@/app/lib/mermaidTourDefaults";
import MermaidTourEditor from "./MermaidTourEditor";

const DEFAULT_PROFILE: AIProfile = {
  personaName: "Rahul Chakradhar",
  roleTagline: "AI/ML Engineer & Full Stack Developer",
  emailSignature: "Best regards,\nRahul Chakradhar",
  availability: "Open for freelance projects, internships, and collaborations.",
  defaultTone: "professional",
  avoidWords: "delve, tapestry, synergy, leverage, cutting-edge, game-changer, realm, elevate",
  customInstructions: "",
  includePortfolioContext: true,
  examples: [],
  promptLibrary: [],
  mermaidTour: DEFAULT_MERMAID_TOUR,
};

export default function AIBrainSection() {
  const [profile, setProfile] = useState<AIProfile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [groqConfigured, setGroqConfigured] = useState<boolean | null>(null);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [exLabel, setExLabel] = useState("");
  const [exContent, setExContent] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/ai-profile");
        const data = await res.json();
        if (data.success && data.profile) {
          setProfile({
            ...data.profile,
            mermaidTour: normalizeMermaidTourConfig(data.profile.mermaidTour),
          });
          setGroqConfigured(Boolean(data.groqConfigured));
        }
      } catch {
        setStatus({ type: "err", text: "Failed to load AI Brain settings." });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/ai-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatus({ type: "err", text: data.error || "Failed to save AI Brain." });
        return;
      }
      setProfile(data.profile);
      setGroqConfigured(Boolean(data.groqConfigured));
      setStatus({ type: "ok", text: "AI Brain saved! All admin AI tools now use this profile." });
    } catch {
      setStatus({ type: "err", text: "Network error while saving AI Brain." });
    } finally {
      setSaving(false);
    }
  };

  const addExample = () => {
    if (!exContent.trim()) return;
    setProfile((prev) => ({
      ...prev,
      examples: [
        ...(prev.examples || []),
        {
          id: `ex_${Date.now()}`,
          label: exLabel.trim() || `Style Example ${(prev.examples?.length || 0) + 1}`,
          content: exContent.trim(),
        },
      ],
    }));
    setExLabel("");
    setExContent("");
  };

  return (
    <div className="paper-card p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--foreground)]/10 pb-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border-2 border-[#101010] bg-[#FFE600] p-2.5 text-[#101010]">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-[var(--foreground)]">
              AI Brain &amp; Writing Profile (Groq)
            </h3>
          </div>
        </div>
        {groqConfigured !== null && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
              groqConfigured
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-rose-300 bg-rose-50 text-rose-800"
            }`}
          >
            {groqConfigured ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Groq Key Connected
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5" /> GROQ_API_KEY Missing
              </>
            )}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-[var(--foreground)]/60">
          <RefreshCw className="h-4 w-4 animate-spin" /> Loading AI Brain...
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
                Persona Name
              </label>
              <input
                type="text"
                value={profile.personaName}
                onChange={(e) => setProfile({ ...profile, personaName: e.target.value })}
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
                Role Tagline
              </label>
              <input
                type="text"
                value={profile.roleTagline}
                onChange={(e) => setProfile({ ...profile, roleTagline: e.target.value })}
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
                Default Tone
              </label>
              <select
                value={profile.defaultTone}
                onChange={(e) =>
                  setProfile({ ...profile, defaultTone: e.target.value as AITone })
                }
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              >
                <option value="professional">Professional</option>
                <option value="friendly">Friendly &amp; Direct</option>
                <option value="technical">Technical &amp; Credible</option>
                <option value="concise">Concise</option>
                <option value="persuasive">Persuasive</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
                Availability Status
              </label>
              <input
                type="text"
                value={profile.availability}
                onChange={(e) => setProfile({ ...profile, availability: e.target.value })}
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
                Email Signature
              </label>
              <textarea
                rows={3}
                value={profile.emailSignature}
                onChange={(e) => setProfile({ ...profile, emailSignature: e.target.value })}
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
                Words / Clichés to Avoid
              </label>
              <textarea
                rows={3}
                value={profile.avoidWords}
                onChange={(e) => setProfile({ ...profile, avoidWords: e.target.value })}
                placeholder="delve, synergy, cutting-edge..."
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--foreground)]/75">
              Custom Training Instructions
            </label>
            <textarea
              rows={3}
              value={profile.customInstructions}
              onChange={(e) => setProfile({ ...profile, customInstructions: e.target.value })}
              placeholder="e.g. When replying to freelance inquiries, mention availability and ask for scope, timeline, and budget."
              className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]/85 cursor-pointer">
            <input
              type="checkbox"
              checked={profile.includePortfolioContext}
              onChange={(e) =>
                setProfile({ ...profile, includePortfolioContext: e.target.checked })
              }
              className="h-4 w-4 accent-[#2457FF]"
            />
            Auto-inject live portfolio knowledge (Projects, Skills, Experience, Certifications)
          </label>

          {/* Few-shot style examples */}
          <div className="space-y-3 rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface-soft)]/50 p-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-[var(--foreground)]/80">
              Style Examples (Few-Shot Training — {profile.examples.length}/8)
            </h4>
            {profile.examples.length > 0 && (
              <div className="space-y-2">
                {profile.examples.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[var(--foreground)]/10 bg-[var(--surface)] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--foreground)]">{ex.label}</p>
                      <p className="mt-1 whitespace-pre-wrap text-[var(--foreground)]/70 line-clamp-3">
                        {ex.content}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setProfile({
                          ...profile,
                          examples: profile.examples.filter((item) => item.id !== ex.id),
                        })
                      }
                      className="rounded p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Label (e.g. Great Reply)"
                value={exLabel}
                onChange={(e) => setExLabel(e.target.value)}
                className="rounded-lg border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground)] sm:col-span-1"
              />
              <input
                type="text"
                placeholder="Paste a sample reply or bio that matches your exact voice..."
                value={exContent}
                onChange={(e) => setExContent(e.target.value)}
                className="rounded-lg border border-[var(--foreground)]/15 bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground)] sm:col-span-2"
              />
              <button
                type="button"
                onClick={addExample}
                disabled={!exContent.trim() || profile.examples.length >= 8}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--foreground)]/20 bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-soft)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Example
              </button>
            </div>
          </div>

          <MermaidTourEditor
            value={profile.mermaidTour || DEFAULT_MERMAID_TOUR}
            onChange={(next) => setProfile((prev) => ({ ...prev, mermaidTour: next }))}
          />

          {status && (
            <div
              className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
                status.type === "ok"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-rose-300 bg-rose-50 text-rose-800"
              }`}
            >
              {status.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              {status.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#101010] bg-[#2457FF] px-5 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[3px_3px_0_#101010] hover:opacity-95 disabled:opacity-60"
            >
              {saving ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving..." : "Save AI Brain"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
