"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, Printer } from "lucide-react";
import type {
  Certification,
  ExperienceItem,
  PortfolioContent,
  Project,
  Skill,
} from "@/app/lib/types";

interface ResumeClientProps {
  content: PortfolioContent | null;
  experiences: ExperienceItem[];
  projects: Project[];
  skills: Skill[];
  certifications: Certification[];
}

export default function ResumeClient({
  content,
  experiences,
  projects,
  skills,
  certifications,
}: ResumeClientProps) {
  const name = content?.heroTitle || "Rahul Chakradhar Perepogu";
  const subtitle =
    content?.heroSubtitle ||
    "AI/ML Engineer • Full Stack Developer • Creative Technologist";
  const email = content?.email || "hello@rahulchakradhar.dev";
  const location = content?.location || "Bengaluru, Karnataka";
  const summary =
    content?.aboutText ||
    content?.seoDescription ||
    "Software engineer focused on practical AI/ML systems and high-craft full-stack web applications.";
  const roadmap = content?.studyRoadmap || [];
  const visibleProjects = projects.slice(0, 6);
  const visibleCerts = certifications.slice(0, 6);

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] text-[#101010] py-8 px-4 sm:px-6 print:bg-white print:p-0">
      {/* Top Action Bar (hidden when printing) */}
      <div className="mx-auto max-w-4xl mb-5 sm:mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-4 py-2.5 sm:py-2 text-xs font-black uppercase tracking-[0.16em] hover:bg-[#FFD83D] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          {content?.resumeUrl && (
            <a
              href={content.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-3 sm:px-4 py-2.5 sm:py-2 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] sm:tracking-[0.14em] hover:bg-[#F3F3F3] transition-colors"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>PDF</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 border-2 border-[#101010] bg-[#101010] px-3 sm:px-5 py-2.5 sm:py-2 text-[11px] sm:text-xs font-black uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#FFFFFF] shadow-[4px_4px_0_#2457FF] hover:bg-[#2457FF] transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span>Save PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Resume Sheet */}
      <article className="mx-auto max-w-4xl border-2 border-[#101010] bg-[#FFFFFF] p-4 sm:p-12 shadow-[5px_5px_0_#101010] sm:shadow-[8px_8px_0_#101010] print:border-0 print:shadow-none print:p-6 overflow-x-clip">
        {/* Header */}
        <header className="border-b-4 border-[#101010] pb-5 sm:pb-6 mb-6 sm:mb-7">
          <h1 className="text-2xl sm:text-5xl font-black uppercase tracking-[-0.04em] leading-[1.02] sm:leading-none break-words">
            {name}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base font-bold text-[#2457FF]">
            {subtitle}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-bold uppercase tracking-[0.08em] sm:tracking-[0.1em] text-[#101010]/70">
            <span>{location}</span>
            <a href={`mailto:${email}`} className="break-all hover:text-[#101010]">
              {email}
            </a>
            <a
              href="https://rahulchakradhar.dev"
              className="hover:text-[#101010]"
            >
              rahulchakradhar.dev
            </a>
          </div>
        </header>

        {/* Summary */}
        <section className="mb-7">
          <h2 className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-3 print:border print:bg-transparent">
            Summary
          </h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[#101010]/85">
            {summary}
          </p>
        </section>

        {/* Experience */}
        {experiences.length > 0 && (
          <section className="mb-7">
            <h2 className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-4 print:border print:bg-transparent">
              Experience
            </h2>
            <div className="space-y-5">
              {experiences.map((exp) => (
                <div key={exp.id} className="border-l-2 border-[#101010] pl-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-black">
                      {exp.role}{" "}
                      <span className="text-[#2457FF]">@ {exp.companyName}</span>
                    </h3>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#101010]/60">
                      {exp.startDate} — {exp.isCurrent ? "Present" : exp.endDate}
                    </span>
                  </div>
                  {exp.shortDescription && (
                    <p className="mt-1.5 whitespace-pre-line text-sm text-[#101010]/80 leading-relaxed">
                      {exp.shortDescription}
                    </p>
                  )}
                  {Array.isArray(exp.achievements) && exp.achievements.length > 0 && (
                    <ul className="mt-2 list-disc pl-5 space-y-1 text-xs sm:text-sm text-[#101010]/80">
                      {exp.achievements.slice(0, 4).map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Projects */}
        {visibleProjects.length > 0 && (
          <section className="mb-7">
            <h2 className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-4 print:border print:bg-transparent">
              Selected Projects
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleProjects.map((p) => {
                const plain = String(p.description || "")
                  .replace(/<[^>]+>/g, " ")
                  .replace(/\s+/g, " ")
                  .trim();
                return (
                  <div
                    key={p.id}
                    className="border border-[#101010]/25 p-3.5 break-inside-avoid"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-black">{p.title}</h3>
                      {p.demo && (
                        <a
                          href={p.demo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2457FF] print:hidden shrink-0"
                          aria-label={`Open ${p.title}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#101010]/75 line-clamp-3 leading-relaxed">
                      {plain}
                    </p>
                    {Array.isArray(p.tech) && p.tech.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {p.tech.slice(0, 4).map((t) => (
                          <span
                            key={t}
                            className="bg-[#F3F3F3] px-1.5 py-0.5 text-[10px] font-bold"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <section className="mb-7">
            <h2 className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-3 print:border print:bg-transparent">
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s.id}
                  className="border border-[#101010] px-2.5 py-1 text-xs font-bold"
                >
                  {s.title}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        {roadmap.length > 0 && (
          <section className="mb-7">
            <h2 className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-4 print:border print:bg-transparent">
              Education
            </h2>
            <div className="space-y-3">
              {roadmap.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#101010]/10 pb-2"
                >
                  <div>
                    <h3 className="text-sm font-black">{r.stage}</h3>
                    <p className="text-xs font-semibold text-[#2457FF]">
                      {r.institution}
                    </p>
                  </div>
                  <span className="text-xs font-bold uppercase text-[#101010]/60">
                    {r.period}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Certifications */}
        {visibleCerts.length > 0 && (
          <section>
            <h2 className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-3 print:border print:bg-transparent">
              Certifications
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-bold text-[#101010]/85">
              {visibleCerts.map((c) => (
                <li key={c.id} className="flex items-start gap-2">
                  <span className="text-[#2457FF]">▪</span>
                  <span>
                    {c.title}
                    {c.issuer ? ` — ${c.issuer}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
