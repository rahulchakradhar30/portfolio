"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  RefreshCw,
  Wand2,
  X,
} from "lucide-react";
import { sanitizeRichHtml } from "@/app/lib/sanitizeRichHtml";
import type { AIAssistTask, AITone } from "@/app/lib/types";

export interface AIAssistButtonProps {
  task: AIAssistTask;
  label?: string;
  placeholder?: string;
  context?: Record<string, unknown>;
  currentText?: string;
  outputFormat?: "plain" | "html";
  onInsert?: (content: string) => void;
  onReplace?: (content: string) => void;
  onData?: (data: Record<string, unknown>) => void;
  quickPresets?: { label: string; prompt: string; task?: AIAssistTask }[];
  className?: string;
  compact?: boolean;
}

const TONES: { value: AITone; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "technical", label: "Technical" },
  { value: "concise", label: "Concise" },
  { value: "persuasive", label: "Persuasive" },
];

const REWRITE_ACTIONS: { task: AIAssistTask; label: string }[] = [
  { task: "polish", label: "Polish" },
  { task: "shorten", label: "Shorten" },
  { task: "expand", label: "Expand" },
  { task: "fix_grammar", label: "Fix Grammar" },
];

export default function AIAssistButton({
  task,
  label = "AI Assist",
  placeholder = "Tell AI what to write or improve...",
  context,
  currentText = "",
  outputFormat = "plain",
  onInsert,
  onReplace,
  onData,
  quickPresets = [],
  className = "",
  compact = false,
}: AIAssistButtonProps) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState<AITone>("professional");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultText, setResultText] = useState("");
  const [resultData, setResultData] = useState<Record<string, unknown> | null>(null);
  const [usedModel, setUsedModel] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runGenerate = async (overridePrompt?: string, overrideTask?: AIAssistTask) => {
    const activeTask = overrideTask || task;
    const activePrompt = (overridePrompt ?? prompt).trim();

    if (!activePrompt && !currentText.trim()) {
      setError("Enter a short instruction or add some existing text first.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: activeTask,
          prompt: activePrompt,
          currentText,
          context,
          tone,
          outputFormat,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to generate text.");
        return;
      }

      setResultText(String(json.content || ""));
      setResultData(json.data && typeof json.data === "object" ? json.data : null);
      setUsedModel(json.model || null);
    } catch {
      setError("Network error while contacting AI endpoint.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!resultText) return;
    await navigator.clipboard.writeText(resultText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const applyPrimary = () => {
    if (onData && resultData) {
      onData(resultData);
      setOpen(false);
      return;
    }
    if (onReplace && resultText) {
      onReplace(resultText);
      setOpen(false);
      return;
    }
    if (onInsert && resultText) {
      onInsert(resultText);
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className={
          className ||
          `inline-flex items-center gap-1.5 rounded-lg border-2 border-[#101010] bg-[#FFE600] font-black uppercase tracking-wider text-[#101010] shadow-[2px_2px_0_#101010] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#101010] ${
            compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]"
          }`
        }
        title="Generate or refine text with Groq AI"
      >
        <Wand2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border-2 border-[#101010] bg-white text-[#101010] shadow-[0_-6px_24px_rgba(0,0,0,0.2)] sm:shadow-[8px_8px_0_#101010]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-[#101010] bg-[#2457FF] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {label} — Groq AI Co-Pilot
                  </h3>
                  <p className="text-[11px] font-medium text-white/85">
                    Trained on your AI Brain profile and live portfolio context
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-white/40 p-1 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Tone selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Tone:
                </span>
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTone(t.value)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-bold transition ${
                      tone === t.value
                        ? "border-[#101010] bg-[#101010] text-white"
                        : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Quick Presets */}
              {quickPresets.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-black uppercase tracking-wider text-slate-500">
                    Quick:
                  </span>
                  {quickPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setPrompt(preset.prompt);
                        runGenerate(preset.prompt, preset.task || task);
                      }}
                      className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Prompt box */}
              <div className="space-y-1.5">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-600">
                  Instruction
                </label>
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={placeholder}
                  className="w-full rounded-xl border-2 border-slate-300 bg-slate-50 p-3 text-sm text-[#101010] focus:border-[#2457FF] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentText.trim() &&
                    REWRITE_ACTIONS.map((action) => (
                      <button
                        key={action.task}
                        type="button"
                        disabled={loading}
                        onClick={() => runGenerate("", action.task)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        {action.label}
                      </button>
                    ))}
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runGenerate()}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#101010] bg-[#2457FF] px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[3px_3px_0_#101010] hover:opacity-95 disabled:opacity-60"
                >
                  {loading ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  {loading ? "Generating..." : resultText ? "Regenerate" : "Generate"}
                </button>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Output Preview */}
              {(resultText || resultData) && (
                <div className="space-y-2 rounded-xl border-2 border-[#101010] bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-black uppercase tracking-wider text-slate-600">
                      Preview {usedModel ? `· ${usedModel}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>

                  {outputFormat === "html" && !resultData ? (
                    <div
                      className="prose prose-sm max-w-none rounded-lg border border-slate-200 bg-white p-3 text-slate-800"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(resultText) }}
                    />
                  ) : (
                    <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-800">
                      {resultText}
                    </div>
                  )}

                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    {onInsert && !onReplace && (
                      <button
                        type="button"
                        onClick={applyPrimary}
                        className="rounded-lg border-2 border-[#101010] bg-[#FFE600] px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#101010] shadow-[2px_2px_0_#101010]"
                      >
                        Insert
                      </button>
                    )}
                    {onReplace && (
                      <button
                        type="button"
                        onClick={applyPrimary}
                        className="rounded-lg border-2 border-[#101010] bg-[#FFE600] px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#101010] shadow-[2px_2px_0_#101010]"
                      >
                        Replace Text
                      </button>
                    )}
                    {onData && resultData && (
                      <button
                        type="button"
                        onClick={applyPrimary}
                        className="rounded-lg border-2 border-[#101010] bg-[#FFE600] px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#101010] shadow-[2px_2px_0_#101010]"
                      >
                        Apply Fields
                      </button>
                    )}
                    {onInsert && onReplace && (
                      <button
                        type="button"
                        onClick={() => {
                          onInsert(resultText);
                          setOpen(false);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Append
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
