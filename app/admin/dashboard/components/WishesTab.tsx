"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  Check,
  Copy,
  Edit3,
  Laptop,
  Play,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  FestivalWish,
  WishAnimation,
  WishDesign,
  WishFrequency,
  WishImageAspect,
  WishMode,
  WishParticleType,
} from "@/app/lib/types";
import {
  ANIMATION_OPTIONS,
  DESIGN_OPTIONS,
  FESTIVAL_PRESETS,
  PARTICLE_OPTIONS,
  formatRelativeWindow,
  getFestivalPreset,
  getWishStatus,
} from "@/app/lib/festivalPresets";
import { adminAPI } from "@/app/lib/adminAPI";
import FestivalWishCard from "@/app/components/FestivalWishCard";
import AIAssistButton from "./AIAssistButton";
import ImageCropModal from "./ImageCropModal";

type DraftWish = Omit<FestivalWish, "id" | "createdAt" | "updatedAt">;

function toLocalInputValue(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function fromLocalInputValue(val: string): string {
  if (!val) return "";
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function createEmptyDraft(presetKey = "diwali"): DraftWish {
  const preset = getFestivalPreset(presetKey);
  const start = new Date();
  const end = new Date(start.getTime() + 48 * 60 * 60 * 1000);
  return {
    title: preset.label,
    presetKey: preset.key,
    enabled: true,
    mode: "text_image",
    design: preset.design,
    animation: preset.animation,
    particleType: preset.particleType,
    badgeText: preset.badgeText,
    headline: preset.headline,
    message: preset.message,
    signature: "— Rahul Chakradhar",
    ctaLabel: "",
    ctaUrl: "",
    imageUrl: "",
    imageAlt: "",
    imageAspect: "16:9",
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    frequency: "session",
    autoCloseSec: 6,
    priority: 10,
    colors: { ...preset.colors },
  };
}

const STATUS_BADGE: Record<
  ReturnType<typeof getWishStatus>,
  { label: string; cls: string }
> = {
  live: { label: "LIVE NOW", cls: "bg-emerald-500/15 text-emerald-600 border-emerald-500/40" },
  scheduled: { label: "SCHEDULED", cls: "bg-blue-500/15 text-blue-600 border-blue-500/40" },
  ended: { label: "ENDED", cls: "bg-neutral-500/15 text-neutral-500 border-neutral-500/30" },
  disabled: { label: "DISABLED", cls: "bg-red-500/15 text-red-600 border-red-500/30" },
};

export default function WishesTab() {
  const [wishes, setWishes] = useState<FestivalWish[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftWish>(() => createEmptyDraft("diwali"));
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewKey, setPreviewKey] = useState(0);
  const [cropFile, setCropFile] = useState<File | null>(null);

  const fetchWishes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/wishes", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to load festival wishes");
        return;
      }
      setWishes(Array.isArray(json.wishes) ? json.wishes : []);
    } catch {
      setError("Network error while loading wishes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishes();
  }, [fetchWishes]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const openNew = () => {
    setEditingId(null);
    setDraft(createEmptyDraft("diwali"));
    setEditorOpen(true);
    setError(null);
  };

  const openEdit = (w: FestivalWish) => {
    setEditingId(w.id);
    setDraft({
      title: w.title,
      presetKey: w.presetKey,
      enabled: w.enabled,
      mode: w.mode,
      design: w.design,
      animation: w.animation,
      particleType: w.particleType,
      badgeText: w.badgeText || "",
      headline: w.headline,
      message: w.message,
      signature: w.signature || "",
      ctaLabel: w.ctaLabel || "",
      ctaUrl: w.ctaUrl || "",
      imageUrl: w.imageUrl || "",
      imageAlt: w.imageAlt || "",
      imageAspect: w.imageAspect,
      startAt: w.startAt,
      endAt: w.endAt,
      frequency: w.frequency,
      autoCloseSec: w.autoCloseSec,
      priority: w.priority,
      colors: { ...w.colors },
    });
    setEditorOpen(true);
    setError(null);
  };

  const duplicateWish = (w: FestivalWish) => {
    setEditingId(null);
    setDraft({
      ...w,
      title: `${w.title} (Copy)`,
      enabled: false,
    });
    setEditorOpen(true);
  };

  const applyPreset = (key: string) => {
    const p = getFestivalPreset(key);
    setDraft((prev) => ({
      ...prev,
      presetKey: p.key,
      title: prev.title && editingId ? prev.title : p.label,
      badgeText: p.badgeText,
      headline: p.headline,
      message: p.message,
      design: p.design,
      animation: p.animation,
      particleType: p.particleType,
      colors: { ...p.colors },
    }));
    setPreviewKey((k) => k + 1);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/admin/wishes/${editingId}` : "/api/admin/wishes";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to save festival wish");
        return;
      }
      await fetchWishes();
      setEditorOpen(false);
      showNotice(editingId ? "Wish updated" : "Wish created");
    } catch {
      setError("Network error while saving wish");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (w: FestivalWish) => {
    try {
      const res = await fetch(`/api/admin/wishes/${w.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !w.enabled }),
      });
      if (res.ok) {
        setWishes((prev) =>
          prev.map((item) =>
            item.id === w.id ? { ...item, enabled: !item.enabled } : item
          )
        );
        showNotice(!w.enabled ? "Wish enabled" : "Wish disabled");
      }
    } catch {
      setError("Failed to toggle wish status");
    }
  };

  const handleDelete = async (w: FestivalWish) => {
    if (!window.confirm(`Delete "${w.title}" permanently?`)) return;
    try {
      const res = await fetch(`/api/admin/wishes/${w.id}`, { method: "DELETE" });
      if (res.ok) {
        setWishes((prev) => prev.filter((item) => item.id !== w.id));
        showNotice("Wish deleted");
      }
    } catch {
      setError("Failed to delete wish");
    }
  };

  const uploadCroppedImage = async (file: File) => {
    setCropFile(null);
    setUploading(true);
    try {
      const res = await adminAPI.uploadToCloudinary(file);
      const url = res?.fileUrl || res?.imageUrl;
      if (url) {
        setDraft((prev) => ({ ...prev, imageUrl: url }));
        showNotice("Image uploaded");
      } else {
        setError("Image upload did not return a URL");
      }
    } catch {
      setError("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const previewWish: FestivalWish = {
    id: editingId || "preview",
    ...draft,
  };

  const inputCls =
    "w-full border border-[var(--foreground)]/18 bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent)]";
  const labelCls =
    "block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]/65 mb-1.5";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--foreground)]/12 pb-4">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--foreground)]">
          Festival Wishes
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchWishes}
            className="inline-flex items-center gap-1.5 border border-[var(--foreground)]/20 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:bg-[var(--foreground)]/5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 bg-[var(--foreground)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--background)] hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Wish
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <Check className="h-4 w-4" />
          {notice}
        </div>
      )}

      {error && !editorOpen && (
        <div className="border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-bold text-red-600">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--foreground)]/55">
          Loading wishes...
        </div>
      ) : wishes.length === 0 ? (
        <div className="border border-dashed border-[var(--foreground)]/20 py-14 px-6 text-center">
          <CalendarClock className="mx-auto h-8 w-8 text-[var(--foreground)]/35 mb-3" />
          <p className="text-sm font-bold text-[var(--foreground)]/75">
            No festival wishes yet
          </p>
          <button
            type="button"
            onClick={openNew}
            className="mt-4 inline-flex items-center gap-1.5 bg-[var(--foreground)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--background)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Wish
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {wishes.map((w) => {
            const status = getWishStatus(w);
            const badge = STATUS_BADGE[status];
            return (
              <div
                key={w.id}
                className="flex flex-col border border-[var(--foreground)]/15 bg-[var(--background)] overflow-hidden"
              >
                {/* Color accent bar */}
                <div
                  className="h-1.5 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${w.colors.accent}, ${w.colors.accentSecondary})`,
                  }}
                />
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <h3 className="mt-1.5 font-bold text-sm truncate text-[var(--foreground)]">
                        {w.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(w)}
                      className={[
                        "h-6 w-11 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer",
                        w.enabled ? "bg-emerald-500" : "bg-[var(--foreground)]/20",
                      ].join(" ")}
                      aria-label={w.enabled ? "Disable wish" : "Enable wish"}
                    >
                      <span
                        className={[
                          "block h-5 w-5 rounded-full bg-white transition-transform",
                          w.enabled ? "translate-x-5" : "translate-x-0",
                        ].join(" ")}
                      />
                    </button>
                  </div>

                  {w.imageUrl && (w.mode === "image" || w.mode === "text_image") && (
                    <div className="h-28 w-full overflow-hidden border border-[var(--foreground)]/10 bg-black/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={w.imageUrl}
                        alt={w.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="text-xs text-[var(--foreground)]/70 line-clamp-2">
                    {w.headline || w.message || "(Image only wish)"}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--foreground)]/60">
                    <span className="border border-[var(--foreground)]/15 px-1.5 py-0.5">
                      {w.mode.replace("_", " + ")}
                    </span>
                    <span className="border border-[var(--foreground)]/15 px-1.5 py-0.5">
                      {w.design}
                    </span>
                    <span className="border border-[var(--foreground)]/15 px-1.5 py-0.5">
                      {w.animation}
                    </span>
                    <span className="border border-[var(--foreground)]/15 px-1.5 py-0.5">
                      P{w.priority}
                    </span>
                  </div>

                  <div className="mt-auto pt-2 border-t border-[var(--foreground)]/10 text-[11px] font-medium text-[var(--foreground)]/65 flex items-center justify-between gap-2">
                    <span>{formatRelativeWindow(w)}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(w)}
                        className="p-1.5 hover:bg-[var(--foreground)]/10 cursor-pointer"
                        aria-label="Edit wish"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateWish(w)}
                        className="p-1.5 hover:bg-[var(--foreground)]/10 cursor-pointer"
                        aria-label="Duplicate wish"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(w)}
                        className="p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                        aria-label="Delete wish"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 sm:p-4">
          <div className="flex flex-col w-full max-w-6xl max-h-[95dvh] bg-[var(--background)] border border-[var(--foreground)]/20 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--foreground)]/12 px-4 sm:px-6 py-3.5 shrink-0">
              <h2 className="text-base font-black tracking-tight">
                {editingId ? "Edit Festival Wish" : "New Festival Wish"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 hover:bg-[var(--foreground)]/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="border-b border-red-500/30 bg-red-500/10 px-4 sm:px-6 py-2 text-xs font-bold text-red-600 shrink-0">
                {error}
              </div>
            )}

            {/* Split Body */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
              {/* Left Form */}
              <div className="lg:col-span-6 p-4 sm:p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-[var(--foreground)]/12">
                {/* Quick Presets */}
                <div>
                  <label className={labelCls}>Festival Preset</label>
                  <div className="flex flex-wrap gap-1.5">
                    {FESTIVAL_PRESETS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => applyPreset(p.key)}
                        className={[
                          "px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer",
                          draft.presetKey === p.key
                            ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                            : "border-[var(--foreground)]/18 hover:bg-[var(--foreground)]/5",
                        ].join(" ")}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Title</label>
                    <input
                      className={inputCls}
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      placeholder="Diwali 2027"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Badge Text</label>
                    <input
                      className={inputCls}
                      value={draft.badgeText || ""}
                      onChange={(e) => setDraft({ ...draft, badgeText: e.target.value })}
                      placeholder="FESTIVAL OF LIGHTS"
                    />
                  </div>
                </div>

                {/* Display Mode */}
                <div>
                  <label className={labelCls}>Display Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "text", label: "Text Only" },
                        { id: "text_image", label: "Text + Image" },
                        { id: "image", label: "Only Image" },
                      ] as { id: WishMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setDraft({ ...draft, mode: m.id });
                          setPreviewKey((k) => k + 1);
                        }}
                        className={[
                          "py-2 text-xs font-bold border cursor-pointer",
                          draft.mode === m.id
                            ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                            : "border-[var(--foreground)]/18 hover:bg-[var(--foreground)]/5",
                        ].join(" ")}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Card Design */}
                <div>
                  <label className={labelCls}>Card Design</label>
                  <div className="grid grid-cols-2 gap-2">
                    {DESIGN_OPTIONS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setDraft({ ...draft, design: d.id as WishDesign });
                          setPreviewKey((k) => k + 1);
                        }}
                        className={[
                          "p-2.5 text-left border cursor-pointer",
                          draft.design === d.id
                            ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                            : "border-[var(--foreground)]/18 hover:bg-[var(--foreground)]/5",
                        ].join(" ")}
                      >
                        <div className="text-xs font-bold">{d.label}</div>
                        <div className="text-[10px] opacity-70">{d.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Animation & Particles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Animation</label>
                    <select
                      className={inputCls}
                      value={draft.animation}
                      onChange={(e) => {
                        setDraft({ ...draft, animation: e.target.value as WishAnimation });
                        setPreviewKey((k) => k + 1);
                      }}
                    >
                      {ANIMATION_OPTIONS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label} — {a.desc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Particles</label>
                    <select
                      className={inputCls}
                      value={draft.particleType}
                      onChange={(e) => {
                        setDraft({
                          ...draft,
                          particleType: e.target.value as WishParticleType,
                        });
                        setPreviewKey((k) => k + 1);
                      }}
                    >
                      {PARTICLE_OPTIONS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Content Fields */}
                {draft.mode !== "image" && (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]/65">
                          Headline & Message
                        </label>
                        <AIAssistButton
                          task="content"
                          compact
                          label="AI Wish Writer"
                          currentText={draft.message}
                          context={{ festival: draft.title }}
                          placeholder={`Write a warm ${draft.title} wish`}
                          quickPresets={[
                            {
                              label: "Warm & Short",
                              prompt: `Write a warm 2-sentence wish for ${draft.title}`,
                            },
                            {
                              label: "Poetic",
                              prompt: `Write a poetic, uplifting wish for ${draft.title}`,
                            },
                            {
                              label: "Tech/Builder",
                              prompt: `Write a creative developer-friendly wish for ${draft.title}`,
                            },
                          ]}
                          onReplace={(text) => setDraft({ ...draft, message: text })}
                          onInsert={(text) => setDraft({ ...draft, message: text })}
                        />
                      </div>
                      <input
                        className={`${inputCls} mb-2`}
                        value={draft.headline}
                        onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                        placeholder="Happy Diwali"
                      />
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={draft.message}
                        onChange={(e) => setDraft({ ...draft, message: e.target.value })}
                        placeholder="Write your festival message..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className={labelCls}>Signature</label>
                        <input
                          className={inputCls}
                          value={draft.signature || ""}
                          onChange={(e) =>
                            setDraft({ ...draft, signature: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>CTA Label</label>
                        <input
                          className={inputCls}
                          value={draft.ctaLabel || ""}
                          onChange={(e) =>
                            setDraft({ ...draft, ctaLabel: e.target.value })
                          }
                          placeholder="Optional"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>CTA URL</label>
                        <input
                          className={inputCls}
                          value={draft.ctaUrl || ""}
                          onChange={(e) =>
                            setDraft({ ...draft, ctaUrl: e.target.value })
                          }
                          placeholder="/projects"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Image Upload */}
                {draft.mode !== "text" && (
                  <div className="space-y-2 border border-[var(--foreground)]/12 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]/65">
                        Wish Image
                      </label>
                      <select
                        className="border border-[var(--foreground)]/18 bg-[var(--background)] px-2 py-1 text-xs"
                        value={draft.imageAspect}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            imageAspect: e.target.value as WishImageAspect,
                          })
                        }
                      >
                        <option value="16:9">16:9</option>
                        <option value="4:3">4:3</option>
                        <option value="1:1">1:1</option>
                        <option value="4:5">4:5</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        className={inputCls}
                        value={draft.imageUrl || ""}
                        onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                        placeholder="https://... or upload"
                      />
                      <label className="inline-flex items-center gap-1.5 border border-[var(--foreground)]/20 px-3 py-2 text-xs font-bold uppercase cursor-pointer hover:bg-[var(--foreground)]/5 shrink-0">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? "..." : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setCropFile(f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* Schedule & Rules */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Start Date & Time</label>
                    <input
                      type="datetime-local"
                      className={inputCls}
                      value={toLocalInputValue(draft.startAt)}
                      onChange={(e) =>
                        setDraft({ ...draft, startAt: fromLocalInputValue(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>End Date & Time</label>
                    <input
                      type="datetime-local"
                      className={inputCls}
                      value={toLocalInputValue(draft.endAt)}
                      onChange={(e) =>
                        setDraft({ ...draft, endAt: fromLocalInputValue(e.target.value) })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls}>Frequency</label>
                    <select
                      className={inputCls}
                      value={draft.frequency}
                      onChange={(e) =>
                        setDraft({ ...draft, frequency: e.target.value as WishFrequency })
                      }
                    >
                      <option value="session">Per Session</option>
                      <option value="daily">Once / Day</option>
                      <option value="once">Once Ever</option>
                      <option value="always">Every Load</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Display Time (s)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      className={inputCls}
                      value={draft.autoCloseSec}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          autoCloseSec: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Priority</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      className={inputCls}
                      value={draft.priority}
                      onChange={(e) =>
                        setDraft({ ...draft, priority: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-5 gap-2">
                  {(
                    [
                      { key: "bg", label: "BG" },
                      { key: "surface", label: "Card" },
                      { key: "accent", label: "Accent" },
                      { key: "accentSecondary", label: "Accent 2" },
                      { key: "text", label: "Text" },
                    ] as const
                  ).map((c) => (
                    <label key={c.key} className="block text-center">
                      <span className="block text-[10px] font-bold uppercase text-[var(--foreground)]/60 mb-1">
                        {c.label}
                      </span>
                      <input
                        type="color"
                        value={draft.colors[c.key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            colors: { ...draft.colors, [c.key]: e.target.value },
                          })
                        }
                        className="h-9 w-full cursor-pointer border border-[var(--foreground)]/18 bg-transparent p-0.5"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Right Live Preview */}
              <div className="lg:col-span-6 p-4 sm:p-6 bg-[#0E131D]/5 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-1 border border-[var(--foreground)]/18 p-0.5 bg-[var(--background)]">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={[
                        "inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold cursor-pointer",
                        previewDevice === "desktop"
                          ? "bg-[var(--foreground)] text-[var(--background)]"
                          : "",
                      ].join(" ")}
                    >
                      <Laptop className="h-3.5 w-3.5" />
                      Laptop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={[
                        "inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold cursor-pointer",
                        previewDevice === "mobile"
                          ? "bg-[var(--foreground)] text-[var(--background)]"
                          : "",
                      ].join(" ")}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Mobile
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewKey((k) => k + 1)}
                    className="inline-flex items-center gap-1.5 border border-[var(--foreground)]/20 bg-[var(--background)] px-3 py-1.5 text-[11px] font-bold uppercase cursor-pointer hover:bg-[var(--foreground)]/5"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Replay
                  </button>
                </div>

                <div
                  className={[
                    "flex-1 flex items-center justify-center border border-[var(--foreground)]/12 bg-[repeating-conic-gradient(#00000008_0%_25%,transparent_0%_50%)] bg-[length:20px_20px] p-4 min-h-[360px] overflow-auto",
                    previewDevice === "mobile" ? "mx-auto w-full max-w-[390px]" : "w-full",
                  ].join(" ")}
                >
                  <FestivalWishCard
                    key={`${previewKey}-${draft.design}-${draft.animation}-${draft.mode}-${previewDevice}`}
                    wish={previewWish}
                    previewDevice={previewDevice}
                    onClose={() => setPreviewKey((k) => k + 1)}
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--foreground)]/12 px-4 sm:px-6 py-3 shrink-0 bg-[var(--background)]">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                />
                Enabled
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="border border-[var(--foreground)]/20 px-4 py-2 text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-[var(--foreground)] px-5 py-2 text-xs font-bold uppercase text-[var(--background)] cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Publish Wish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ImageCropModal
        file={cropFile}
        onCancel={() => setCropFile(null)}
        onConfirm={uploadCroppedImage}
      />
    </div>
  );
}
