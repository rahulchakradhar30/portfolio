"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error);
  }, [error]);

  return (
    <main className="relative min-h-[100dvh] w-full flex items-center justify-center px-5 py-16 bg-[#FFFFFF] text-[#101010]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(16,16,16,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,16,16,0.05) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <div className="relative z-10 w-full max-w-xl border-2 border-[#101010] bg-[#FFFFFF] p-7 sm:p-10 shadow-[10px_10px_0_#FF3535]">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#101010] pb-4 mb-6">
          <span className="border-2 border-[#101010] bg-[#FFD83D] px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#101010]">
            PRESSURE SPIKE
          </span>
          {error.digest && (
            <span className="font-mono text-[10px] font-bold text-[#101010]/55">
              REF: {error.digest}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.03em]">
          Temporary Hull Reset
        </h1>
        <p className="mt-3 text-sm sm:text-base font-medium leading-relaxed text-[#101010]/75">
          Something unexpected interrupted this view. Retry to restore the section or return home.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#101010] px-6 py-3 text-xs font-black uppercase tracking-[0.18em] text-[#FFFFFF] shadow-[4px_4px_0_#2457FF] hover:bg-[#2457FF] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reload Surface
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-6 py-3 text-xs font-black uppercase tracking-[0.18em] text-[#101010] hover:bg-[#FFD83D] transition-colors"
          >
            <Home className="h-4 w-4" />
            Go Home
          </Link>
        </div>
      </div>
    </main>
  );
}
