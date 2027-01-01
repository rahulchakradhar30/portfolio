"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Briefcase, FileText, Mail, X, Zap } from "lucide-react";
import type { PortfolioContent, Project } from "@/app/lib/types";

interface RecruiterModeToggleProps {
  content: PortfolioContent | null;
}

/**
 * One-click "Pitch Me in 30 Seconds" executive overlay for Theme 03.
 * Compresses the entire portfolio into a zero-animation scannable brief.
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
      <div className="fixed bottom-4 left-4 z-[85] flex items-center gap-2 print:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open 30-second Recruiter Mode"
          className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFD83D] px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-[#101010] shadow-[3px_3px_0_#101010] hover:bg-[#101010] hover:text-[#FFFFFF] transition-colors cursor-pointer"
        >
          <Zap className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">30s Pitch</span>
        </button>

        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new KeyboardEvent("keydown", { key: "k", ctrlKey: true })
            )
          }
          aria-label="Open command palette"
          title="Quick jump (Ctrl+K)"
          className="hidden sm:inline-flex items-center border-2 border-[#101010] bg-[#FFFFFF] px-2.5 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[3px_3px_0_#101010] hover:bg-[#2457FF] hover:text-[#FFFFFF] transition-colors cursor-pointer"
        >
          ⌘K
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="30-Second Recruiter Brief"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-[#101010]/70 p-4"
        >
          <div className="relative w-full max-w-2xl max-h-[88dvh] overflow-y-auto border-2 border-[#101010] bg-[#FFFFFF] p-6 sm:p-8 text-[#101010] shadow-[10px_10px_0_#2457FF]">
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#101010] pb-4 mb-5">
              <div>
                <span className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-2">
                  RECRUITER BRIEF • 30 SEC
                </span>
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.03em]">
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
                className="h-9 w-9 inline-flex items-center justify-center border-2 border-[#101010] hover:bg-[#FFD83D] cursor-pointer shrink-0"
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                      className="block border-2 border-[#101010] p-3 hover:bg-[#FFFBEB] transition-colors"
                    >
                      <div className="text-xs font-black truncate">{p.title}</div>
                      <div className="mt-1 text-[10px] text-[#101010]/70 line-clamp-2">
                        {p.description}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Instant Actions */}
            <div className="flex flex-wrap gap-2.5 pt-4 border-t-2 border-[#101010]/15">
              <Link
                href="/resume"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#101010] px-4 py-2.5 text-xs font-black uppercase tracking-[0.14em] text-[#FFFFFF] hover:bg-[#2457FF] transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
                Live Resume
              </Link>
              <Link
                href="/hire"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFD83D] px-4 py-2.5 text-xs font-black uppercase tracking-[0.14em] text-[#101010] hover:bg-[#101010] hover:text-[#FFFFFF] transition-colors"
              >
                <Briefcase className="h-3.5 w-3.5" />
                Hire Me
              </Link>
              <Link
                href="/systems"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-4 py-2.5 text-xs font-black uppercase tracking-[0.14em] hover:bg-[#F3F3F3] transition-colors"
              >
                Architecture Map
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-4 py-2.5 text-xs font-black uppercase tracking-[0.14em] hover:bg-[#F3F3F3] transition-colors"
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
