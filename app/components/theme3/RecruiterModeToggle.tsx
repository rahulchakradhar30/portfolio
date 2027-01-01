"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Briefcase, FileText, Mail, Search, X, Zap } from "lucide-react";
import type { PortfolioContent, Project } from "@/app/lib/types";

interface RecruiterModeToggleProps {
  content: PortfolioContent | null;
}

/**
 * One-click "Pitch Me in 30 Seconds" executive overlay + Quick Jump trigger for Theme 03.
 * Mobile-first bottom sheet on phones, centered editorial modal on tablet/desktop.
 */
export default function RecruiterModeToggle({ content }: RecruiterModeToggleProps) {
  const [open, setOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!open || projects.length > 0) return;
    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list: Project[] = Array.isArray(json?.projects)
          ? json.projects
          : Array.isArray(json)
          ? json
          : [];
        const featured = list.filter((p) => p.featured);
        setProjects((featured.length >= 3 ? featured : list).slice(0, 3));
      })
      .catch(() => {});
  }, [open, projects.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const email = content?.email || "hello@rahulchakradhar.dev";

  return (
    <>
      <div
        className="fixed left-3 sm:left-4 z-[85] flex items-center gap-2 print:hidden"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open 30-second Recruiter Mode"
          className="inline-flex h-10 sm:h-auto items-center gap-1.5 border-2 border-[#101010] bg-[#FFD83D] px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[3px_3px_0_#101010] hover:bg-[#101010] hover:text-[#FFFFFF] active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer"
        >
          <Zap className="h-3.5 w-3.5 shrink-0" />
          <span>30s Pitch</span>
        </button>

        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new KeyboardEvent("keydown", { key: "k", ctrlKey: true })
            )
          }
          aria-label="Open quick search"
          title="Quick jump (Ctrl+K)"
          className="inline-flex h-10 sm:h-auto items-center justify-center gap-1 border-2 border-[#101010] bg-[#FFFFFF] px-2.5 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[3px_3px_0_#101010] hover:bg-[#2457FF] hover:text-[#FFFFFF] active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer"
        >
          <Search className="h-3.5 w-3.5 sm:hidden" />
          <span className="hidden sm:inline">⌘K</span>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="30-Second Recruiter Brief"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-[#101010]/70 p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto border-t-2 sm:border-2 border-[#101010] bg-[#FFFFFF] p-5 sm:p-8 text-[#101010] shadow-[0_-6px_0_#2457FF] sm:shadow-[10px_10px_0_#2457FF]"
            style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
          >
            {/* Mobile drag handle indicator */}
            <div className="sm:hidden mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#101010]/20" />

            <div className="flex items-start justify-between gap-3 border-b-2 border-[#101010] pb-4 mb-5">
              <div className="min-w-0">
                <span className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-2">
                  RECRUITER BRIEF • 30 SEC
                </span>
                <h2 className="text-xl sm:text-3xl font-black uppercase tracking-[-0.03em] break-words">
                  {content?.heroTitle || "Rahul Chakradhar Perepogu"}
                </h2>
                <p className="mt-1 text-xs sm:text-sm font-bold text-[#2457FF]">
                  {content?.heroSubtitle || "AI/ML Engineer • Full Stack Developer"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Recruiter Mode"
                className="h-10 w-10 inline-flex items-center justify-center border-2 border-[#101010] hover:bg-[#FFD83D] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-[#101010]/85 whitespace-pre-line mb-5">
              {content?.aboutText ||
                "AI/ML Engineer and Full Stack Developer shipping production Next.js applications, intelligent tools, and resilient cloud systems."}
            </p>

            {/* Top 3 Projects */}
            <div className="mb-6">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#101010]/55 mb-2.5">
                Top Shipped Projects
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {projects.length === 0 ? (
                  <p className="text-xs text-[#101010]/55 sm:col-span-3">
                    Loading featured projects...
                  </p>
                ) : (
                  projects.map((p) => (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      onClick={() => setOpen(false)}
                      className="block border-2 border-[#101010] p-3 hover:bg-[#FFFBEB] active:bg-[#FFD83D] transition-colors"
                    >
                      <div className="text-xs font-black truncate">{p.title}</div>
                      <div className="mt-1 text-[11px] sm:text-[10px] text-[#101010]/70 line-clamp-2">
                        {p.description}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Instant Actions — 2x2 grid on mobile, row on desktop */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 pt-4 border-t-2 border-[#101010]/15">
              <Link
                href="/resume"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 border-2 border-[#101010] bg-[#101010] px-3 sm:px-4 py-3 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] text-[#FFFFFF] hover:bg-[#2457FF] transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
                Live Resume
              </Link>
              <Link
                href="/hire"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 border-2 border-[#101010] bg-[#FFD83D] px-3 sm:px-4 py-3 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] text-[#101010] hover:bg-[#101010] hover:text-[#FFFFFF] transition-colors"
              >
                <Briefcase className="h-3.5 w-3.5" />
                Hire Me
              </Link>
              <Link
                href="/systems"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-3 sm:px-4 py-3 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] hover:bg-[#F3F3F3] transition-colors"
              >
                Systems
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center justify-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-3 sm:px-4 py-3 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] hover:bg-[#F3F3F3] transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
