"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative min-h-[100dvh] w-full flex items-center justify-center px-5 py-16 bg-[#FFFFFF] text-[#101010] overflow-hidden">
      {/* Subtle Swiss grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(16,16,16,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,16,16,0.05) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      {/* Decorative ocean depth wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56"
        style={{
          background:
            "linear-gradient(to top, rgba(36,87,255,0.09), rgba(18,184,134,0.04) 45%, transparent)",
        }}
      />

      {/* Floating decorative rings */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute top-20 left-[12%] h-10 w-10 rounded-full border-2 border-[#101010] bg-[#FFD83D]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute bottom-24 right-[14%] h-14 w-14 rounded-full border-2 border-[#101010] bg-[#2457FF]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute top-32 right-[18%] h-4 w-4 rounded-full border-2 border-[#101010] bg-[#FF3535]"
      />

      <div className="relative z-10 w-full max-w-2xl border-2 border-[#101010] bg-[#FFFFFF] p-7 sm:p-12 shadow-[10px_10px_0_#2457FF]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#101010] pb-4 mb-7">
          <span className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FF3535] px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#FFFFFF]">
            <Compass className="h-3.5 w-3.5" />
            DEPTH: -4040M
          </span>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#101010]/60">
            ERR_SIGNAL_LOST
          </span>
        </div>

        <p className="text-[clamp(4.5rem,18vw,9rem)] font-black leading-[0.82] tracking-[-0.06em] text-[#101010]">
          4<span className="text-[#2457FF]">0</span>4
        </p>

        <h1 className="mt-4 text-2xl sm:text-4xl font-black uppercase tracking-[-0.03em] text-[#101010]">
          Lost Below the Surface
        </h1>
        <p className="mt-3 max-w-lg text-sm sm:text-base font-medium leading-relaxed text-[#101010]/75">
          This route drifted out of charted waters. Head back to the surface to explore projects, skills, and case studies.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 border-2 border-[#101010] bg-[#FFD83D] px-6 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-[#101010] shadow-[4px_4px_0_#101010] hover:bg-[#101010] hover:text-[#FFFFFF] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Resurface Home
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center justify-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-6 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-[#101010] hover:bg-[#F3F3F3] transition-colors"
          >
            Browse Projects
          </Link>
        </div>
      </div>
    </main>
  );
}
