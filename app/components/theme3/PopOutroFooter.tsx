"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, ArrowUpRight, FileText } from "lucide-react";
import type { PortfolioContent } from "@/app/lib/types";
import {
  MagneticButton,
  PopMarquee,
  PopTypewriterText,
} from "./motion/motionPrimitives";

interface PopOutroFooterProps {
  content: PortfolioContent | null;
  brandName: string;
  reducedMotion?: boolean;
}

export default function PopOutroFooter({
  content,
  reducedMotion = false,
}: PopOutroFooterProps) {
  const closingBadge = content?.closingBadge?.trim() || "FIN. / CLOSING STATEMENT";
  const closingHeading = content?.closingHeading?.trim() || "MAKE IT";
  const closingHighlight = content?.closingHighlight?.trim() || "UNFORGETTABLE.";
  const closingCtaLabel = content?.closingCtaLabel?.trim() || "Start a Conversation";

  const [istTime, setIstTime] = useState("");
  const [resurfacing, setResurfacing] = useState(false);
  const [activeDivers, setActiveDivers] = useState<number>(1);

  useEffect(() => {
    let tabId = "";
    try {
      tabId = sessionStorage.getItem("ocean_tab_id") || "";
      if (!tabId) {
        tabId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem("ocean_tab_id", tabId);
      }
    } catch {
      tabId = `tmp-${Math.random().toString(36).slice(2, 8)}`;
    }

    const ping = () => {
      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tabId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (typeof json?.count === "number" && json.count >= 1) {
            setActiveDivers(json.count);
          }
        })
        .catch(() => {});
    };

    ping();
    const pid = window.setInterval(ping, 45_000);
    return () => window.clearInterval(pid);
  }, []);

  useEffect(() => {
    const tick = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }).format(new Date());
        setIstTime(formatted.toUpperCase());
      } catch {
        setIstTime("");
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleResurface = () => {
    setResurfacing(true);
    window.dispatchEvent(new CustomEvent("ocean-resurface-sfx"));
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => setResurfacing(false), 1100);
  };

  return (
    <footer className="relative w-full bg-transparent text-[#101010] overflow-x-clip">
      {/* Reverse Seamless Outro Marquee */}
      <div className="border-b-2 border-[#101010] bg-[#FFD83D] py-2 sm:py-3 text-[#101010]">
        <PopMarquee
          items={[
            "READY FOR THE NEXT CHAPTER",
            "OPEN FOR COLLABORATION",
            "DESIGN + ENGINEERING",
            "BUILT WITH PRECISION",
          ]}
          direction="right"
          durationSeconds={56}
          accentColor="#FF3535"
          className="text-xs sm:text-sm font-black uppercase tracking-[0.22em]"
        />
      </div>

      {/* Cinematic Outro Statement with Continuous Loops & Blur-to-Sharp Reveal */}
      <div className="relative mx-auto max-w-[1600px] px-3 sm:px-6 lg:px-12 pt-10 pb-28 sm:pt-20 sm:pb-28 md:pt-28 md:pb-24">
        <div
          aria-hidden="true"
          className="popart-halftone-red pointer-events-none absolute top-12 right-8 h-32 w-32 opacity-20 hidden md:block pop-float-y"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-10 right-44 h-12 w-12 rounded-full border-2 border-[#101010] bg-[#2457FF] pop-spin-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute bottom-28 left-8 h-5 w-16 border-2 border-[#101010] bg-[#FFD83D] pop-drift-x"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div>
            <span className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FF3535] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFFFFF] mb-5">
              <span className="h-2 w-2 rounded-full bg-[#FFD83D] pop-pulse-scale" />
              {closingBadge}
            </span>
            <h2 className="font-bold uppercase leading-[0.9] tracking-[-0.035em] text-[clamp(2.05rem,9vw,7.8rem)] break-words">
              <span>{closingHeading} </span>
              <span className="text-[#2457FF]">
                <PopTypewriterText
                  text={closingHighlight}
                  cursorColor="#FFD83D"
                  speedMs={62}
                  reducedMotion={reducedMotion}
                />
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <MagneticButton reducedMotion={reducedMotion}>
              <Link
                href="/hire"
                className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#101010] px-7 py-4 text-xs font-black uppercase tracking-[0.2em] text-[#FFFFFF] pop-shadow-blue hover:bg-[#2457FF] transition-colors"
              >
                {closingCtaLabel}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </MagneticButton>
            <button
              type="button"
              onClick={handleResurface}
              aria-label="Resurface to top"
              title="Resurface to top"
              className="flex h-12 w-12 items-center justify-center border-2 border-[#101010] bg-[#FFFFFF] pop-shadow-sm hover:bg-[#FFD83D] active:translate-y-0.5 transition-all cursor-pointer"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Live Studio Telemetry Strip */}
        <div className="mt-12 sm:mt-14 pt-6 border-t-2 border-[#101010] flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-[10px] sm:text-xs font-black uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#101010]/75">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-2 sm:gap-5">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full bg-[#12B886] animate-pulse" />
              BLR / IST {istTime || "--:--:--"}
            </span>
            <span className="hidden sm:inline text-[#101010]/30">|</span>
            <span className="whitespace-nowrap">
              {activeDivers > 1
                ? `${activeDivers} DIVERS ONLINE`
                : "LIVE SESSION"}
            </span>
            <span className="hidden md:inline text-[#101010]/30">|</span>
            <span className="hidden md:inline whitespace-nowrap">OCEAN 03 EDITION</span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-2">
            <Link
              href="/resume"
              className="inline-flex items-center gap-1.5 border border-[#101010] bg-[#FFFFFF] px-3 py-1.5 hover:bg-[#FFD83D] transition-colors text-[#101010]"
            >
              <FileText className="h-3.5 w-3.5" />
              Live Resume
            </Link>
            <Link href="/systems" className="py-1 hover:text-[#2457FF] transition-colors">
              Systems
            </Link>
            <Link href="/now" className="py-1 hover:text-[#2457FF] transition-colors">
              Now
            </Link>
            <Link href="/lab" className="py-1 hover:text-[#2457FF] transition-colors">
              Build Log
            </Link>
            <Link href="/projects" className="py-1 hover:text-[#2457FF] transition-colors">
              Projects
            </Link>
          </div>
        </div>

        {/* Minimal Footer Line */}
        <div className="mt-6 pt-5 border-t border-[#101010]/15 text-center">
          <p className="text-sm sm:text-base font-bold tracking-[-0.01em] text-[#101010]">
            Made with{" "}
            <span
              role="img"
              aria-label="love"
              style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
            >
              ❤️
            </span>{" "}
            and{" "}
            <span
              role="img"
              aria-label="coffee"
              style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
            >
              ☕
            </span>
            !
          </p>
        </div>
      </div>

      {/* Bubble-rush overlay when resurfacing to top */}
      <AnimatePresence>
        {resurfacing && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
          >
            {[8, 17, 26, 35, 44, 52, 61, 70, 79, 88, 94].map((left, idx) => (
              <motion.span
                key={left}
                initial={{ opacity: 0.9, y: "102vh", scale: 0.6 }}
                animate={{ opacity: 0, y: "-12vh", scale: 1.25 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.78 + (idx % 4) * 0.08,
                  delay: (idx % 5) * 0.04,
                  ease: "easeOut",
                }}
                className="absolute rounded-full border-2 border-[#101010]"
                style={{
                  left: `${left}%`,
                  width: 12 + (idx % 3) * 8,
                  height: 12 + (idx % 3) * 8,
                  backgroundColor:
                    idx % 3 === 0 ? "#FFD83D" : idx % 3 === 1 ? "#2457FF" : "#FFFFFF",
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>
    </footer>
  );
}
