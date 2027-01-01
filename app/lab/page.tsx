import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { SITE_NAME } from "@/app/lib/seoSchemas";

export const metadata: Metadata = {
  title: `Build Log | ${SITE_NAME}`,
  description:
    "Chronological changelog of real shipped features, architecture upgrades, and experiments on rahulchakradhar.dev.",
};

interface LabEntry {
  version: string;
  date: string;
  tag: string;
  accent: string;
  title: string;
  summary: string;
  href?: string;
}

const LAB_ENTRIES: LabEntry[] = [
  {
    version: "v3.6",
    date: "JAN 2027",
    tag: "CRAFT",
    accent: "#FFD83D",
    title: "Ocean Atmosphere, Live Resume, Dynamic OG & Error Pages",
    summary:
      "Added scroll-reactive ocean depth lighting with sunlit caustics, rising bubble-rush Resurface button with water FX, dynamic Pop Art OpenGraph cards, custom 404/error/global-error boundaries, live printable /resume view, vCard contact export, and Executive/Technical project toggle.",
    href: "/resume",
  },
  {
    version: "v3.5",
    date: "JAN 2027",
    tag: "FEATURE",
    accent: "#2457FF",
    title: "Festival Wishing Card Engine",
    summary:
      "Built a scheduled post-bootstrap greeting system supporting Text Only, Text + Image, and Only Image modes across 4 card designs and 5 entrance animations, with 14 festival presets, AI Wish Writer integration, and live mobile/laptop preview in Admin.",
  },
  {
    version: "v3.4",
    date: "DEC 2026",
    tag: "AUDIO",
    accent: "#12B886",
    title: "Depth-Reactive Procedural Ocean Soundscape",
    summary:
      "Synthesized a 7-layer Web Audio API underwater soundscape with zero static MP3 downloads, scroll-depth volume/filter response, mobile speaker dynamics compressor, water-click FX, and an Admin kill-switch.",
  },
  {
    version: "v3.3",
    date: "DEC 2026",
    tag: "GRAPH",
    accent: "#FF3535",
    title: "Bidirectional Skill Evidence Graph",
    summary:
      "LinkedIn-style evidence modal connecting each skill directly to the verified certifications, shipped projects, and experience roles where it was earned or applied.",
    href: "/skills",
  },
  {
    version: "v3.2",
    date: "DEC 2026",
    tag: "COMMS",
    accent: "#2457FF",
    title: "Two-Way Isolated Client Reply Threads & Groq AI Co-Pilot",
    summary:
      "Created email-gated conversation threads at /reply/[token], Gmail-style compose modal, unread badge counters, and a portfolio-trained Groq AI Co-Pilot inside the Admin studio.",
  },
  {
    version: "v3.1",
    date: "DEC 2026",
    tag: "SECURITY",
    accent: "#101010",
    title: "Passkey WebAuthn Hardening & Login Audit Logs",
    summary:
      "Promoted native biometric Passkeys to primary login, enforced strict server-side session idle expiry, added honeypot/press-and-hold bot checks, and built a dedicated login audit trail.",
  },
];

export default function LabPage() {
  return (
    <main className="min-h-[100dvh] bg-[#FFFFFF] text-[#101010] px-4 sm:px-6 lg:px-12 py-10 sm:py-20 overflow-x-clip">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-4 py-2 text-xs font-black uppercase tracking-[0.16em] shadow-[3px_3px_0_#101010] hover:bg-[#FFD83D] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back Home
          </Link>
          <span className="border-2 border-[#101010] bg-[#FFD83D] px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em]">
            CONTINUOUSLY SHIPPED
          </span>
        </div>

        <header className="border-b-4 border-[#101010] pb-8 mb-12">
          <h1 className="text-[clamp(2.5rem,8vw,5.2rem)] font-black uppercase leading-[0.88] tracking-[-0.04em]">
            Build <span className="text-[#2457FF]">Log</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm sm:text-base font-medium leading-relaxed text-[#101010]/75">
            Real shipped versions, architecture upgrades, and interactive experiments powering this portfolio.
          </p>
        </header>

        <div className="relative space-y-6 border-l-4 border-[#101010] pl-6 sm:pl-10">
          {LAB_ENTRIES.map((entry) => (
            <article
              key={entry.version}
              className="relative border-2 border-[#101010] bg-[#FFFFFF] p-5 sm:p-7 shadow-[6px_6px_0_#101010] hover:shadow-[8px_8px_0_#2457FF] transition-shadow"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[34px] sm:-left-[50px] top-6 h-4 w-4 rounded-full border-2 border-[#101010]"
                style={{ backgroundColor: entry.accent }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="border-2 border-[#101010] px-2.5 py-0.5 font-mono text-xs font-black"
                    style={{
                      backgroundColor: entry.accent,
                      color:
                        entry.accent === "#FFD83D" ? "#101010" : "#FFFFFF",
                    }}
                  >
                    {entry.version}
                  </span>
                  <span className="border border-[#101010]/30 bg-[#F3F3F3] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.16em]">
                    {entry.tag}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010]/55">
                  {entry.date}
                </span>
              </div>

              <h2 className="text-lg sm:text-2xl font-black tracking-[-0.02em]">
                {entry.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#101010]/78">
                {entry.summary}
              </p>

              {entry.href && (
                <Link
                  href={entry.href}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.16em] text-[#2457FF] hover:text-[#101010]"
                >
                  Open Live View
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
