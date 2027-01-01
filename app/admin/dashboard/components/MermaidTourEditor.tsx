"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { MermaidTourConfig, TourStopConfig } from "@/app/lib/types";

interface MermaidTourEditorProps {
  value: MermaidTourConfig;
  onChange: (next: MermaidTourConfig) => void;
}

export default function MermaidTourEditor({
  value,
  onChange,
}: MermaidTourEditorProps) {
  const [newStopTitle, setNewStopTitle] = useState("");
  const [newStopTarget, setNewStopTarget] = useState("/#");
  const [newStopNarration, setNewStopNarration] = useState("");

  const [newFaqQ, setNewFaqQ] = useState("");
  const [newFaqA, setNewFaqA] = useState("");
  const [newPrompt, setNewPrompt] = useState("");

  const moveStop = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= value.stops.length) return;
    const copy = [...value.stops];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onChange({ ...value, stops: copy });
  };

  const updateStop = (idx: number, patch: Partial<TourStopConfig>) => {
    const copy = value.stops.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...value, stops: copy });
  };

  const removeStop = (idx: number) => {
    onChange({ ...value, stops: value.stops.filter((_, i) => i !== idx) });
  };

  const addStop = () => {
    if (!newStopTitle.trim() || !newStopTarget.trim()) return;
    const hashPart = newStopTarget.includes("#")
      ? newStopTarget.split("#")[1]?.trim()
      : undefined;
    const item: TourStopConfig = {
      id: `stop_${Date.now()}`,
      title: newStopTitle.trim(),
      target: newStopTarget.trim(),
      sectionId: hashPart || undefined,
      narration: newStopNarration.trim() || `Exploring ${newStopTitle.trim()}.`,
      enabled: true,
    };
    onChange({ ...value, stops: [...value.stops, item] });
    setNewStopTitle("");
    setNewStopTarget("/#");
    setNewStopNarration("");
  };

  const addFaq = () => {
    if (!newFaqQ.trim() || !newFaqA.trim()) return;
    onChange({
      ...value,
      faqs: [
        ...value.faqs,
        {
          id: `faq_${Date.now()}`,
          question: newFaqQ.trim(),
          answer: newFaqA.trim(),
        },
      ],
    });
    setNewFaqQ("");
    setNewFaqA("");
  };

  const addQuickPrompt = () => {
    if (!newPrompt.trim()) return;
    onChange({
      ...value,
      quickPrompts: [...value.quickPrompts, newPrompt.trim()].slice(0, 8),
    });
    setNewPrompt("");
  };

  const inputCls =
    "w-full rounded-lg border border-[var(--foreground)]/18 bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[#2457FF]";
  const labelCls =
    "block text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]/60 mb-1";

  return (
    <div className="space-y-5 border-t border-[var(--foreground)]/12 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-black uppercase tracking-wider text-[var(--foreground)]">
          Mermaid AI Tour Guide ({value.name || "Pearl"})
        </h4>
        <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={value.enabled}
              onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            />
            Enabled
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={value.autoAnalyzeStop}
              onChange={(e) =>
                onChange({ ...value, autoAnalyzeStop: e.target.checked })
              }
            />
            Auto-Analyze Stops
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={value.autoStartAfterIntro !== false}
              onChange={(e) =>
                onChange({ ...value, autoStartAfterIntro: e.target.checked })
              }
            />
            Auto-Start After Intro
          </label>
        </div>
      </div>

      {/* Persona & Guardrails */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Mermaid Name</label>
          <input
            className={inputCls}
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder="Pearl"
          />
        </div>
        <div>
          <label className={labelCls}>Welcome Greeting</label>
          <input
            className={inputCls}
            value={value.greeting}
            onChange={(e) => onChange({ ...value, greeting: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Strict Scope Rules</label>
          <textarea
            rows={2}
            className={inputCls}
            value={value.strictRules}
            onChange={(e) => onChange({ ...value, strictRules: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Off-Topic Refusal Message</label>
          <textarea
            rows={2}
            className={inputCls}
            value={value.offTopicRefusal}
            onChange={(e) =>
              onChange({ ...value, offTopicRefusal: e.target.value })
            }
          />
        </div>
      </div>

      {/* Reorderable Tour Stops */}
      <div className="space-y-2.5">
        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--foreground)]/70">
          Tour Stop Order ({value.stops.length})
        </div>

        <div className="space-y-2">
          {value.stops.map((stop, idx) => (
            <div
              key={stop.id}
              className="rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface-soft)]/50 p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#101010] text-[10px] font-black text-[#FFD83D]">
                    {idx + 1}
                  </span>
                  <input
                    className="rounded border border-[var(--foreground)]/15 bg-white px-2 py-1 text-xs font-bold"
                    value={stop.title}
                    onChange={(e) => updateStop(idx, { title: e.target.value })}
                  />
                  <input
                    className="w-36 rounded border border-[var(--foreground)]/15 bg-white px-2 py-1 font-mono text-[11px]"
                    value={stop.target}
                    onChange={(e) => {
                      const t = e.target.value;
                      const hashPart = t.includes("#")
                        ? t.split("#")[1]?.trim()
                        : undefined;
                      updateStop(idx, { target: t, sectionId: hashPart || undefined });
                    }}
                  />
                </div>
                <div className="flex items-center gap-1">
                  <label className="mr-1 inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stop.enabled !== false}
                      onChange={(e) =>
                        updateStop(idx, { enabled: e.target.checked })
                      }
                    />
                    On
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStop(idx, -1)}
                    aria-label="Move stop up"
                    className="p-1 rounded border border-[var(--foreground)]/15 bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === value.stops.length - 1}
                    onClick={() => moveStop(idx, 1)}
                    aria-label="Move stop down"
                    className="p-1 rounded border border-[var(--foreground)]/15 bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStop(idx)}
                    aria-label="Delete stop"
                    className="p-1 rounded border border-red-200 bg-white text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <textarea
                rows={2}
                className={inputCls}
                value={stop.narration}
                onChange={(e) => updateStop(idx, { narration: e.target.value })}
                placeholder="Fallback narration / intro text for this stop..."
              />
            </div>
          ))}
        </div>

        {/* Add Stop */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
          <input
            className={`${inputCls} sm:col-span-3`}
            placeholder="Stop title"
            value={newStopTitle}
            onChange={(e) => setNewStopTitle(e.target.value)}
          />
          <input
            className={`${inputCls} sm:col-span-2 font-mono`}
            placeholder="/#section or /route"
            value={newStopTarget}
            onChange={(e) => setNewStopTarget(e.target.value)}
          />
          <input
            className={`${inputCls} sm:col-span-5`}
            placeholder="Short narration for this stop"
            value={newStopNarration}
            onChange={(e) => setNewStopNarration(e.target.value)}
          />
          <button
            type="button"
            onClick={addStop}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-[#101010] bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#FFD83D] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="space-y-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--foreground)]/70">
          Quick Prompt Chips
        </div>
        <div className="flex flex-wrap gap-1.5">
          {value.quickPrompts.map((p, idx) => (
            <span
              key={`${p}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--foreground)]/20 bg-white px-2.5 py-1 text-[11px] font-bold"
            >
              {p}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    quickPrompts: value.quickPrompts.filter((_, i) => i !== idx),
                  })
                }
                className="text-red-500 cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="Add quick question chip..."
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
          />
          <button
            type="button"
            onClick={addQuickPrompt}
            className="rounded-lg border border-[var(--foreground)]/20 bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#FFD83D] cursor-pointer shrink-0"
          >
            Add
          </button>
        </div>
      </div>

      {/* Verified Portfolio FAQs */}
      <div className="space-y-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--foreground)]/70">
          Verified FAQ Knowledge ({value.faqs.length})
        </div>
        <div className="space-y-1.5">
          {value.faqs.map((faq) => (
            <div
              key={faq.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-[var(--foreground)]/12 bg-white px-3 py-2 text-xs"
            >
              <div>
                <div className="font-bold">{faq.question}</div>
                <div className="text-[var(--foreground)]/70">{faq.answer}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    faqs: value.faqs.filter((f) => f.id !== faq.id),
                  })
                }
                className="text-red-500 shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            className={`${inputCls} sm:col-span-4`}
            placeholder="Question about Rahul..."
            value={newFaqQ}
            onChange={(e) => setNewFaqQ(e.target.value)}
          />
          <input
            className={`${inputCls} sm:col-span-6`}
            placeholder="Verified answer..."
            value={newFaqA}
            onChange={(e) => setNewFaqA(e.target.value)}
          />
          <button
            type="button"
            onClick={addFaq}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-[#101010] bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#FFD83D] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>
      </div>
    </div>
  );
}
