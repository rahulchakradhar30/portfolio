"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Cpu, Database, Globe, Lock, Sparkles, Volume2 } from "lucide-react";

interface ArchNode {
  id: string;
  label: string;
  layer: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
  role: string;
  tradeoffTitle: string;
  tradeoffDetail: string;
  connections: string[];
}

const NODES: ArchNode[] = [
  {
    id: "ui",
    label: "Client UI & Themes",
    layer: "LAYER 01 • EDGE",
    accent: "#FFD83D",
    icon: Globe,
    role: "Three isolated theme packs (Paper, Spatial, Pop Ocean 03) driven by live Firestore config with zero cross-theme bleed.",
    tradeoffTitle: "Why theme packs instead of simple CSS variables?",
    tradeoffDetail:
      "Pop Ocean 03 uses custom kinetic typography, underwater canvas physics, and editorial layouts that CSS color tokens alone cannot express cleanly without polluting Themes 1 & 2.",
    connections: ["router", "audio"],
  },
  {
    id: "router",
    label: "Next.js App Router",
    layer: "LAYER 02 • SERVER",
    accent: "#2457FF",
    icon: Cpu,
    role: "Server-rendered metadata, dynamic OpenGraph cards, public read APIs, and rate-limited admin endpoints in one cohesive TypeScript codebase.",
    tradeoffTitle: "Why dynamic generateMetadata + Route Handlers?",
    tradeoffDetail:
      "SEO edits in Admin reflect immediately on live page loads and shared social links without requiring a full rebuild or redeploy.",
    connections: ["ui", "auth", "db", "ai"],
  },
  {
    id: "auth",
    label: "WebAuthn & Sessions",
    layer: "LAYER 03 • SECURITY",
    accent: "#FF3535",
    icon: Lock,
    role: "Biometric Passkeys, TOTP/Email 2FA, HMAC-signed idle session expiry, honeypot bot traps, and dedicated login audit logs.",
    tradeoffTitle: "Why Passkeys over SMS OTP?",
    tradeoffDetail:
      "WebAuthn hardware-backed credentials are phishing-resistant, instant on laptop/mobile biometrics, and carry zero per-SMS cost or carrier delay.",
    connections: ["router", "db"],
  },
  {
    id: "db",
    label: "Firebase Firestore",
    layer: "LAYER 04 • DATA",
    accent: "#12B886",
    icon: Database,
    role: "Stores projects, skills evidence links, certifications, experience, festival wishes, isolated reply threads, and audit logs.",
    tradeoffTitle: "Why Firestore over a rigid SQL schema?",
    tradeoffDetail:
      "CMS content evolves frequently (rich text blocks, theme configs, custom sections, festival presets). Document flexibility lets new features ship cleanly with zero migration downtime.",
    connections: ["router", "auth"],
  },
  {
    id: "ai",
    label: "Groq AI Co-Pilot",
    layer: "LAYER 05 • INTELLIGENCE",
    accent: "#2457FF",
    icon: Sparkles,
    role: "Powers both the public portfolio assistant and Admin drafting across projects, emails, replies, and festival wishes using live portfolio context.",
    tradeoffTitle: "Why Groq inference instead of heavy local models?",
    tradeoffDetail:
      "Sub-second streaming responses keep Admin editing and visitor chat snappy without provisioning dedicated GPU servers.",
    connections: ["router"],
  },
  {
    id: "audio",
    label: "Procedural Web Audio",
    layer: "LAYER 06 • PHYSICS",
    accent: "#FFD83D",
    icon: Volume2,
    role: "7-layer underwater soundscape synthesized live in the browser with scroll-depth low-pass filtering, mobile dynamics compressor, and water-click FX.",
    tradeoffTitle: "Why synthesize audio instead of shipping MP3 files?",
    tradeoffDetail:
      "Zero audio download payload, seamless infinite variation (no audible loop seam), and real-time reaction to scroll depth, clicks, and mobile speaker limits.",
    connections: ["ui"],
  },
];

export default function SystemsMapClient() {
  const [selectedId, setSelectedId] = useState<string>("ui");
  const detailRef = React.useRef<HTMLElement>(null);
  const active = NODES.find((n) => n.id === selectedId) || NODES[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#FFFFFF] text-[#101010] px-4 sm:px-6 lg:px-12 py-12 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-4 py-2 text-xs font-black uppercase tracking-[0.16em] shadow-[3px_3px_0_#101010] hover:bg-[#FFD83D] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back Home
          </Link>
          <span className="border-2 border-[#101010] bg-[#2457FF] px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#FFFFFF]">
            INTERACTIVE MAP
          </span>
        </div>

        <header className="border-b-4 border-[#101010] pb-8 mb-10">
          <h1 className="text-[clamp(2.4rem,8vw,5rem)] font-black uppercase leading-[0.88] tracking-[-0.04em]">
            System <span className="text-[#2457FF]">Architecture</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm sm:text-base font-medium leading-relaxed text-[#101010]/75">
            Click any node below to inspect how data flows through this portfolio and the real engineering tradeoffs behind each decision.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Interactive Node Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {NODES.map((node) => {
              const Icon = node.icon;
              const isSelected = node.id === active.id;
              const isConnected = active.connections.includes(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => handleSelect(node.id)}
                  className={[
                    "text-left border-2 border-[#101010] p-5 transition-all cursor-pointer",
                    isSelected
                      ? "bg-[#101010] text-[#FFFFFF] shadow-[7px_7px_0_#2457FF] -translate-y-0.5"
                      : isConnected
                      ? "bg-[#FFFBEB] text-[#101010] shadow-[5px_5px_0_#FFD83D]"
                      : "bg-[#FFFFFF] text-[#101010] opacity-75 hover:opacity-100 hover:shadow-[4px_4px_0_#101010]",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center border-2 border-[#101010]"
                      style={{
                        backgroundColor: node.accent,
                        color: node.accent === "#FFD83D" ? "#101010" : "#FFFFFF",
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`text-[9px] font-black uppercase tracking-[0.16em] ${
                        isSelected ? "text-[#FFD83D]" : "text-[#101010]/55"
                      }`}
                    >
                      {isConnected ? "LINKED" : node.layer.split(" • ")[1]}
                    </span>
                  </div>
                  <div className="text-base font-black tracking-tight">{node.label}</div>
                  <div
                    className={`mt-1 text-[10px] font-bold uppercase tracking-[0.14em] ${
                      isSelected ? "text-white/60" : "text-[#101010]/50"
                    }`}
                  >
                    {node.layer}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail & Tradeoff Panel */}
          <aside
            ref={detailRef}
            className="lg:col-span-5 border-2 border-[#101010] bg-[#FFFFFF] p-5 sm:p-7 shadow-[6px_6px_0_#101010] sm:shadow-[8px_8px_0_#101010] lg:sticky lg:top-8 scroll-mt-6"
          >
            <span
              className="inline-block border-2 border-[#101010] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.18em]"
              style={{
                backgroundColor: active.accent,
                color: active.accent === "#FFD83D" ? "#101010" : "#FFFFFF",
              }}
            >
              {active.layer}
            </span>
            <h2 className="mt-3 text-2xl font-black tracking-tight">{active.label}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#101010]/80">{active.role}</p>

            <div className="mt-6 border-t-2 border-[#101010] pt-5">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FF3535] mb-2">
                Engineering Tradeoff
              </p>
              <h3 className="text-sm font-black">{active.tradeoffTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#101010]/78">
                {active.tradeoffDetail}
              </p>
            </div>

            <div className="mt-6 border-t border-[#101010]/15 pt-4">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#101010]/55 mb-2">
                Connected Layers
              </p>
              <div className="flex flex-wrap gap-2">
                {active.connections.map((cid) => {
                  const target = NODES.find((n) => n.id === cid);
                  if (!target) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedId(cid)}
                      className="border border-[#101010] bg-[#F3F3F3] px-2.5 py-1 text-[11px] font-bold hover:bg-[#FFD83D] transition-colors cursor-pointer"
                    >
                      → {target.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
