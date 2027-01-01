"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Compass,
  List,
  Loader2,
  Send,
  X,
} from "lucide-react";
import type { MermaidTourConfig, TourStopConfig } from "@/app/lib/types";
import { DEFAULT_MERMAID_TOUR } from "@/app/lib/mermaidTourDefaults";
import MermaidIllustration from "./MermaidIllustration";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  action?: { label: string; href: string } | null;
}

const TOUR_ACTIVE_KEY = "pearl_tour_active_v1";
const TOUR_STEP_KEY = "pearl_tour_step_v1";
const TOUR_HINT_KEY = "pearl_tour_hint_seen_v1";
const TOUR_AUTO_GREETED_KEY = "pearl_auto_greeted_v1";

function getAnchorPath(target: string): { path: string; hash: string } {
  const [rawPath, rawHash] = target.split("#");
  return {
    path: rawPath && rawPath.trim() ? rawPath.trim() : "/",
    hash: rawHash ? rawHash.trim() : "",
  };
}

export default function PopMermaidTour() {
  const pathname = usePathname() || "/";
  const router = useRouter();

  const [config, setConfig] = useState<MermaidTourConfig>(DEFAULT_MERMAID_TOUR);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"tour" | "ask">("tour");
  const [stopsOpen, setStopsOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [swimming, setSwimming] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // AI Q&A & per-stop cached analysis
  const [stopAnalysis, setStopAnalysis] = useState<Record<string, string>>({});
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const isHiddenRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/reply");

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Load live Mermaid tour config (order, name, FAQs, rules) from Admin
  useEffect(() => {
    if (isHiddenRoute) return;
    fetch("/api/tour-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.tour) {
          setConfig(json.tour as MermaidTourConfig);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [isHiddenRoute]);

  const activeStops = useMemo<TourStopConfig[]>(
    () => config.stops.filter((s) => s.enabled !== false),
    [config.stops]
  );

  const currentStop = activeStops[stepIdx] || activeStops[0] || null;

  // Brief first-visit tooltip + auto-greet & start tour right after bootstrap finishes
  useEffect(() => {
    if (!loaded || !config.enabled || isHiddenRoute || activeStops.length === 0) return;

    const triggerAutoGreet = () => {
      try {
        if (sessionStorage.getItem(TOUR_AUTO_GREETED_KEY) === "1") return;
        sessionStorage.setItem(TOUR_AUTO_GREETED_KEY, "1");
        sessionStorage.setItem(TOUR_HINT_KEY, "1");
      } catch {
        // ignore storage errors
      }
      if (config.autoStartAfterIntro === false) {
        setShowHint(true);
        window.setTimeout(() => setShowHint(false), 6500);
        return;
      }

      setShowHint(false);
      setStepIdx(0);
      setMode("tour");
      setSwimming(true);
      window.setTimeout(() => setSwimming(false), 1200);
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: config.greeting,
        },
      ]);
      // Preload greeting as stop 0 narration so she greets warmly first!
      const firstStop = activeStops[0];
      if (firstStop) {
        setStopAnalysis((prev) => ({
          ...prev,
          [firstStop.id]: config.greeting,
        }));
      }
      setOpen(true);
      try {
        sessionStorage.setItem(TOUR_ACTIVE_KEY, "1");
        if (firstStop) sessionStorage.setItem(TOUR_STEP_KEY, firstStop.id);
      } catch {
        // ignore
      }
    };

    const onPortfolioReady = () => {
      triggerAutoGreet();
    };

    window.addEventListener("portfolio-ready-for-tour", onPortfolioReady);

    // Fallback for visits where IntroOverlay already finished before listener mounted
    // (or direct visits to sub-pages like /projects)
    const fallbackTimer =
      pathname !== "/"
        ? undefined
        : window.setTimeout(() => {
            if (sessionStorage.getItem("introPlayed") === "true") {
              triggerAutoGreet();
            }
          }, 1200);

    return () => {
      window.removeEventListener("portfolio-ready-for-tour", onPortfolioReady);
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
    };
  }, [loaded, config.enabled, config.autoStartAfterIntro, config.greeting, isHiddenRoute, activeStops, pathname]);

  // Resume active tour seamlessly across route transitions
  useEffect(() => {
    if (!loaded || isHiddenRoute || activeStops.length === 0) return;
    try {
      const wasActive = sessionStorage.getItem(TOUR_ACTIVE_KEY) === "1";
      const savedStepId = sessionStorage.getItem(TOUR_STEP_KEY);
      if (wasActive && savedStepId) {
        const idx = activeStops.findIndex((s) => s.id === savedStepId);
        if (idx >= 0) {
          setStepIdx(idx);
          setOpen(true);
        }
      }
    } catch {
      // ignore storage issues
    }
  }, [loaded, isHiddenRoute, activeStops]);

  // Scroll + subtle highlight on the active section
  const focusSection = useCallback((stop: TourStopConfig) => {
    const id = stop.sectionId || getAnchorPath(stop.target).hash;
    if (!id) return;
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-4", "ring-[#2457FF]/60", "ring-offset-4");
      window.setTimeout(() => {
        el.classList.remove("ring-4", "ring-[#2457FF]/60", "ring-offset-4");
      }, 2100);
    }, 180);
  }, []);

  // Automatically ask Groq AI to analyze the stop Pearl just swam to
  const analyzeStop = useCallback(
    async (stop: TourStopConfig) => {
      if (!config.autoAnalyzeStop) return;
      if (stopAnalysis[stop.id]) return;

      setAnalyzingId(stop.id);
      try {
        const res = await fetch("/api/tour-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "analyze_stop",
            stopTitle: stop.title,
            stopNarration: stop.narration,
            stopHint: stop.aiPromptHint || "",
          }),
        });
        const json = await res.json();
        if (json?.answer) {
          setStopAnalysis((prev) => ({ ...prev, [stop.id]: String(json.answer) }));
        }
      } catch {
        // Fallback to curated narration silently
      } finally {
        setAnalyzingId((cur) => (cur === stop.id ? null : cur));
      }
    },
    [config.autoAnalyzeStop, stopAnalysis]
  );

  // Navigate Pearl to any stop index (handles cross-page jumps!)
  const goToStop = useCallback(
    (idx: number) => {
      const stop = activeStops[idx];
      if (!stop) return;
      setStepIdx(idx);
      setMode("tour");
      setStopsOpen(false);
      setSwimming(true);
      window.setTimeout(() => setSwimming(false), 1100);

      try {
        sessionStorage.setItem(TOUR_ACTIVE_KEY, "1");
        sessionStorage.setItem(TOUR_STEP_KEY, stop.id);
      } catch {
        // ignore
      }

      const { path, hash } = getAnchorPath(stop.target);
      if (path !== pathname) {
        router.push(hash ? `${path}#${hash}` : path);
      } else {
        focusSection(stop);
      }

      analyzeStop(stop);
    },
    [activeStops, pathname, router, focusSection, analyzeStop]
  );

  const handleOpenPearl = () => {
    setShowHint(false);
    try {
      sessionStorage.setItem(TOUR_HINT_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(true);
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: config.greeting,
        },
      ]);
    }
    if (currentStop && mode === "tour") {
      try {
        sessionStorage.setItem(TOUR_ACTIVE_KEY, "1");
        sessionStorage.setItem(TOUR_STEP_KEY, currentStop.id);
      } catch {
        // ignore
      }
      analyzeStop(currentStop);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setStopsOpen(false);
    try {
      sessionStorage.removeItem(TOUR_ACTIVE_KEY);
      sessionStorage.removeItem(TOUR_STEP_KEY);
    } catch {
      // ignore
    }
  };

  const handleAsk = async (presetPrompt?: string) => {
    const q = (presetPrompt ?? question).trim();
    if (!q || asking) return;
    setQuestion("");
    setMode("ask");

    const userMsg: ChatMsg = {
      id: `u_${Date.now()}`,
      role: "user",
      content: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setAsking(true);

    try {
      const res = await fetch("/api/tour-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "qa",
          question: q,
          stopTitle: currentStop?.title || "",
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const json = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: String(json?.answer || config.offTopicRefusal),
          action: json?.suggestedAction || null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content:
            "I drifted off for a second — please try asking your portfolio question again!",
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  useEffect(() => {
    if (mode === "ask") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, mode, asking]);

  if (!loaded || !config.enabled || isHiddenRoute || activeStops.length === 0) {
    return null;
  }

  // On desktop, Pearl playfully alternates sides as she swims to each stop!
  const onLeftSide = !isMobile && open && stepIdx % 2 === 1;
  const activeNarrative =
    (currentStop && stopAnalysis[currentStop.id]) || currentStop?.narration || "";

  const renderPanelContent = () => (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-[#101010] bg-[#101010] px-4 py-2.5 text-[#FFFFFF]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-[#12B886] animate-pulse shrink-0" />
          <span className="text-[11px] font-black uppercase tracking-[0.18em] truncate">
            {config.name} • AI Tour Guide
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setStopsOpen((v) => !v)}
            aria-label="All tour stops"
            className="h-7 w-7 inline-flex items-center justify-center border border-white/25 hover:bg-white/15 cursor-pointer"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Pearl tour"
            className="h-7 w-7 inline-flex items-center justify-center border border-white/25 hover:bg-[#FF3535] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mode tabs */}
      <div className="grid grid-cols-2 border-b-2 border-[#101010] bg-[#F3F3F3] text-[10px] font-black uppercase tracking-[0.16em]">
        <button
          type="button"
          onClick={() => setMode("tour")}
          className={`py-2 cursor-pointer transition-colors ${
            mode === "tour"
              ? "bg-[#FFD83D] text-[#101010]"
              : "text-[#101010]/60 hover:text-[#101010]"
          }`}
        >
          Guided Tour ({stepIdx + 1}/{activeStops.length})
        </button>
        <button
          type="button"
          onClick={() => setMode("ask")}
          className={`py-2 border-l-2 border-[#101010] cursor-pointer transition-colors ${
            mode === "ask"
              ? "bg-[#2457FF] text-[#FFFFFF]"
              : "text-[#101010]/60 hover:text-[#101010]"
          }`}
        >
          Ask {config.name}
        </button>
      </div>

      {/* Stop Jump Drawer */}
      {stopsOpen && (
        <div className="max-h-52 overflow-y-auto border-b-2 border-[#101010] bg-[#FFFBEB] p-2 space-y-1">
          {activeStops.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToStop(idx)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-xs font-bold border cursor-pointer ${
                idx === stepIdx
                  ? "border-[#101010] bg-[#FFD83D]"
                  : "border-transparent hover:border-[#101010]/30 hover:bg-white"
              }`}
            >
              <span className="truncate">
                {idx + 1}. {s.title}
              </span>
              <span className="text-[10px] opacity-55 shrink-0">{s.target}</span>
            </button>
          ))}
        </div>
      )}

      {/* Body */}
      {mode === "tour" && currentStop ? (
        <div className="p-4 space-y-3.5 max-h-[42dvh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 border border-[#101010] bg-[#12B886] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#FFFFFF]">
              <Compass className="h-3 w-3" />
              {currentStop.title}
            </span>
            <span className="font-mono text-[10px] font-bold text-[#101010]/50">
              {currentStop.target}
            </span>
          </div>

          <div className="text-sm leading-relaxed text-[#101010]/85 whitespace-pre-line min-h-[56px]">
            {analyzingId === currentStop.id && !stopAnalysis[currentStop.id] ? (
              <span className="inline-flex items-center gap-2 text-xs font-bold text-[#2457FF]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {config.name} is analyzing {currentStop.title}...
              </span>
            ) : (
              activeNarrative
            )}
          </div>

          {currentStop.ctaLabel && currentStop.ctaHref && (
            <button
              type="button"
              onClick={() => router.push(currentStop.ctaHref!)}
              className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFD83D] px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] hover:bg-[#101010] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              {currentStop.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Quick follow-up chips */}
          {config.quickPrompts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#101010]/12">
              {config.quickPrompts.slice(0, 3).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleAsk(p)}
                  className="border border-[#101010]/30 bg-[#FAFAFA] px-2 py-1 text-[10px] font-bold hover:border-[#101010] hover:bg-[#FFD83D] transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          {/* Tour Step Navigation */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-[#101010]">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => goToStop(stepIdx - 1)}
              className="inline-flex items-center gap-1 border-2 border-[#101010] bg-white px-3 py-1.5 text-[11px] font-black uppercase tracking-wider disabled:opacity-35 cursor-pointer hover:bg-[#F3F3F3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            <div className="flex items-center gap-1">
              {activeStops.map((s, idx) => (
                <span
                  key={s.id}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: idx === stepIdx ? 14 : 6,
                    backgroundColor: idx === stepIdx ? "#2457FF" : "rgba(16,16,16,0.2)",
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                stepIdx < activeStops.length - 1 ? goToStop(stepIdx + 1) : handleClose()
              }
              className="inline-flex items-center gap-1 border-2 border-[#101010] bg-[#101010] px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white cursor-pointer hover:bg-[#2457FF]"
            >
              {stepIdx < activeStops.length - 1 ? "Next" : "Done"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* Q&A View */
        <div className="flex flex-col">
          <div className="p-3.5 space-y-2.5 max-h-[38dvh] overflow-y-auto bg-[#FAFAFA]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] px-3 py-2 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line border-2 border-[#101010] ${
                    m.role === "user"
                      ? "bg-[#2457FF] text-white"
                      : "bg-white text-[#101010]"
                  }`}
                >
                  {m.content}
                </div>
                {m.action && (
                  <button
                    type="button"
                    onClick={() => {
                      const { path, hash } = getAnchorPath(m.action!.href);
                      if (path !== pathname) {
                        router.push(hash ? `${path}#${hash}` : path);
                      } else if (hash) {
                        document
                          .getElementById(hash)
                          ?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 border border-[#101010] bg-[#FFD83D] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider hover:bg-[#101010] hover:text-white cursor-pointer"
                  >
                    {m.action.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
            {asking && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2457FF]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {config.name} is thinking...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex items-center gap-2 border-t-2 border-[#101010] bg-white p-2.5"
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask ${config.name} about Rahul...`}
              className="flex-1 min-w-0 border border-[#101010]/30 px-2.5 py-2 text-xs outline-none focus:border-[#2457FF]"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              aria-label="Send question"
              className="h-9 w-9 inline-flex items-center justify-center border-2 border-[#101010] bg-[#101010] text-white hover:bg-[#2457FF] disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );

  return (
    <div className="print:hidden">
      {/* ── DESKTOP: Swimming Mermaid + Anchored Speech Card ── */}
      {!isMobile && (
        <motion.div
          animate={{
            x: onLeftSide ? 0 : 0,
            bottom: open ? 24 : 20,
          }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
          className={`fixed z-[115] flex items-end gap-3 ${
            onLeftSide ? "left-6 flex-row-reverse" : "right-6 flex-row"
          }`}
          style={{ bottom: open ? 24 : 20 }}
        >
          <AnimatePresence>
            {open && (
              <motion.div
                key="pearl-desktop-card"
                initial={{ opacity: 0, scale: 0.9, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 12 }}
                transition={{ duration: 0.25 }}
                className="w-[380px] border-2 border-[#101010] bg-white shadow-[8px_8px_0_#2457FF] overflow-hidden"
              >
                {renderPanelContent()}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <AnimatePresence>
              {!open && showHint && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute -top-11 right-0 whitespace-nowrap border-2 border-[#101010] bg-[#FFD83D] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[3px_3px_0_#101010]"
                >
                  Tour with {config.name}?
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => (open ? handleClose() : handleOpenPearl())}
              aria-label={`Open ${config.name} AI Tour Guide`}
              className="group relative flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <MermaidIllustration
                size={open ? 104 : 88}
                swimming={swimming}
                facingLeft={onLeftSide}
              />
              {!open && (
                <span className="mt-1 border-2 border-[#101010] bg-[#101010] px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.18em] text-[#FFD83D] shadow-[2px_2px_0_#2457FF] group-hover:bg-[#2457FF] group-hover:text-white transition-colors">
                  {config.name}
                </span>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* ── MOBILE: Compact Floating Pearl + Dedicated Bottom Sheet ── */}
      {isMobile && (
        <>
          {!open && (
            <div
              className="fixed right-3 z-[115] flex flex-col items-end gap-1.5"
              style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
            >
              <AnimatePresence>
                {showHint && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[2px_2px_0_#101010]"
                  >
                    Tour with {config.name}?
                  </motion.div>
                )}
              </AnimatePresence>
              <button
                type="button"
                onClick={handleOpenPearl}
                aria-label={`Open ${config.name} AI Tour Guide`}
                className="flex flex-col items-center cursor-pointer"
              >
                <MermaidIllustration size={66} swimming={false} />
                <span className="-mt-1 border-2 border-[#101010] bg-[#101010] px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.16em] text-[#FFD83D]">
                  {config.name}
                </span>
              </button>
            </div>
          )}

          <AnimatePresence>
            {open && (
              <motion.div
                key="pearl-mobile-sheet"
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 60 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-x-0 bottom-0 z-[125] border-t-2 border-[#101010] bg-white shadow-[0_-8px_24px_rgba(16,16,16,0.2)]"
                style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
              >
                <div className="flex items-center gap-2 px-3 pt-2 pb-1 bg-[#101010]">
                  <MermaidIllustration size={34} swimming={swimming} className="-my-1" />
                  <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#FFD83D]">
                    {config.name} is guiding you
                  </span>
                </div>
                {renderPanelContent()}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
