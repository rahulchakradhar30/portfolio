import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen, Cpu, Hammer } from "lucide-react";
import { SITE_NAME } from "@/app/lib/seoSchemas";
import serverFirebaseHelpers from "@/app/lib/firebaseServer";
import type { PortfolioContent } from "@/app/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Now | ${SITE_NAME}`,
  description:
    "What Rahul Chakradhar is currently building, learning, and exploring right now.",
};

export default async function NowPage() {
  const raw = (await serverFirebaseHelpers
    .getPortfolioContent()
    .catch(() => null)) as PortfolioContent | null;

  const updated = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const blocks = [
    {
      label: "Currently Building",
      accent: "#FFD83D",
      icon: Hammer,
      text:
        raw?.nowBuilding ||
        raw?.heroSubtitle ||
        "Practical AI/ML systems and high-craft full-stack web experiences with Next.js, TypeScript, and modern inference APIs.",
    },
    {
      label: "Currently Learning",
      accent: "#2457FF",
      icon: Cpu,
      text:
        raw?.nowLearning ||
        "Production RAG evaluation pipelines, low-latency agentic workflows, and performance-first browser graphics.",
    },
    {
      label: "Exploring & Reading",
      accent: "#12B886",
      icon: BookOpen,
      text:
        raw?.nowExploring ||
        "Systems design patterns, clean editorial typography, procedural Web Audio synthesis, and human-centered interfaces.",
    },
  ];

  return (
    <main className="min-h-[100dvh] bg-[#FFFFFF] text-[#101010] px-4 sm:px-6 lg:px-12 py-12 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-4 py-2 text-xs font-black uppercase tracking-[0.16em] shadow-[3px_3px_0_#101010] hover:bg-[#FFD83D] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back Home
          </Link>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#101010]/60">
            UPDATED {updated.toUpperCase()}
          </span>
        </div>

        <header className="border-b-4 border-[#101010] pb-8 mb-10">
          <h1 className="text-[clamp(2.6rem,9vw,5.4rem)] font-black uppercase leading-[0.88] tracking-[-0.04em]">
            Right <span className="text-[#2457FF]">Now</span>
          </h1>
          <p className="mt-4 text-sm sm:text-base font-medium text-[#101010]/75">
            A calm snapshot of my current focus from {raw?.location || "Bengaluru, Karnataka"}.
          </p>
        </header>

        <div className="space-y-5">
          {blocks.map((b) => {
            const Icon = b.icon;
            return (
              <section
                key={b.label}
                className="border-2 border-[#101010] bg-[#FFFFFF] p-6 sm:p-8 shadow-[6px_6px_0_#101010]"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center border-2 border-[#101010]"
                    style={{
                      backgroundColor: b.accent,
                      color: b.accent === "#FFD83D" ? "#101010" : "#FFFFFF",
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-xs font-black uppercase tracking-[0.2em]">
                    {b.label}
                  </h2>
                </div>
                <p className="text-sm sm:text-base leading-relaxed text-[#101010]/85 font-medium">
                  {b.text}
                </p>
              </section>
            );
          })}
        </div>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:flex sm:flex-wrap gap-3">
          <Link
            href="/lab"
            className="inline-flex items-center justify-center border-2 border-[#101010] bg-[#FFD83D] px-5 py-3 sm:py-2.5 text-xs font-black uppercase tracking-[0.16em] shadow-[3px_3px_0_#101010] hover:bg-[#101010] hover:text-[#FFFFFF] transition-colors"
          >
            View Build Log
          </Link>
          <Link
            href="/systems"
            className="inline-flex items-center justify-center border-2 border-[#101010] bg-[#FFFFFF] px-5 py-3 sm:py-2.5 text-xs font-black uppercase tracking-[0.16em] hover:bg-[#F3F3F3] transition-colors"
          >
            System Architecture
          </Link>
        </div>
      </div>
    </main>
  );
}
