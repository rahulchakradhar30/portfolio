"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  ExternalLink,
  FolderGit2,
  X,
} from "lucide-react";
import type { Certification, ExperienceItem, Project, Skill } from "@/app/lib/types";
import SkillIcon from "./SkillIcon";

interface SkillEvidenceModalProps {
  skill: Skill | null;
  onClose: () => void;
  variant?: "popart" | "classic";
}

function norm(v?: string) {
  return String(v || "").trim().toLowerCase();
}

export default function SkillEvidenceModal({
  skill,
  onClose,
  variant = "popart",
}: SkillEvidenceModalProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!skill) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setLoading(true);
    });
    Promise.all([
      fetch("/api/admin/projects").then((r) => (r.ok ? r.json() : { projects: [] })).catch(() => ({ projects: [] })),
      fetch("/api/admin/certifications").then((r) => (r.ok ? r.json() : { certifications: [] })).catch(() => ({ certifications: [] })),
      fetch("/api/experiences").then((r) => (r.ok ? r.json() : { experiences: [] })).catch(() => ({ experiences: [] })),
    ])
      .then(([pData, cData, eData]) => {
        if (cancelled) return;
        setProjects(Array.isArray(pData.projects) ? pData.projects : []);
        setCertifications(Array.isArray(cData.certifications) ? cData.certifications : []);
        setExperiences(Array.isArray(eData.experiences) ? eData.experiences : []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [skill, onClose]);

  const linked = useMemo(() => {
    if (!skill) return { certs: [], projs: [], exps: [] };
    const skillId = skill.id;
    const skillTitle = norm(skill.title);

    const explicitProjIds = new Set(skill.linkedProjectIds || []);
    const explicitCertIds = new Set(skill.linkedCertificationIds || []);
    const explicitExpIds = new Set(skill.linkedExperienceIds || []);

    const certs = certifications.filter((c) => explicitCertIds.has(c.id));

    const projs = projects.filter((p) => {
      if (explicitProjIds.has(p.id)) return true;
      if (
        skillTitle &&
        Array.isArray(p.tech) &&
        p.tech.some((t) => norm(t) === skillTitle)
      ) {
        return true;
      }
      return false;
    });

    const exps = experiences.filter((e) => {
      if (explicitExpIds.has(e.id)) return true;
      if (
        Array.isArray(e.skills) &&
        e.skills.some((s: string) => norm(s) === skillTitle || s === skillId)
      ) {
        return true;
      }
      if (
        Array.isArray(e.technologies) &&
        e.technologies.some((t: string) => norm(t) === skillTitle || t === skillId)
      ) {
        return true;
      }
      return false;
    });

    return { certs, projs, exps };
  }, [skill, projects, certifications, experiences]);

  const totalCount = linked.certs.length + linked.projs.length + linked.exps.length;
  const isPop = variant === "popart";

  return (
    <AnimatePresence>
      {skill && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#101010]/65 p-0 sm:p-5 backdrop-blur-[2px]"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${skill.title} evidence`}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden ${
              isPop
                ? "border-2 border-[#101010] bg-[#FFFFFF] text-[#101010] shadow-[0_-6px_24px_rgba(0,0,0,0.2)] sm:shadow-[8px_8px_0_#2457FF]"
                : "rounded-t-2xl sm:rounded-2xl border border-[#7a5f47]/20 bg-white text-[#2f241b] shadow-2xl"
            }`}
          >
            {/* Header */}
            <div
              className={`flex items-start justify-between gap-3 px-4 py-4 sm:px-6 ${
                isPop
                  ? "border-b-2 border-[#101010] bg-[#101010] text-white"
                  : "border-b border-[#7a5f47]/15 bg-[#faf6f0]"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center p-1.5 ${
                    isPop
                      ? "border-2 border-white bg-white"
                      : "rounded-xl border border-[#7a5f47]/20 bg-white"
                  }`}
                >
                  <SkillIcon icon={skill.icon} title={skill.title} className="h-7 w-7" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-[10px] font-black uppercase tracking-[0.18em] ${
                      isPop ? "text-[#FFD83D]" : "text-[#8d6b4e]"
                    }`}
                  >
                    Skill Proof · {skill.proficiency}%
                  </p>
                  <h2 className="truncate text-lg sm:text-xl font-black tracking-tight">
                    {skill.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close skill details"
                className={`shrink-0 p-1.5 transition cursor-pointer ${
                  isPop
                    ? "border border-white/40 text-white hover:bg-[#FF3535]"
                    : "rounded-lg text-[#5f4a38] hover:bg-[#7a5f47]/10"
                }`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {skill.description && (
                <p
                  className={`text-sm leading-relaxed ${
                    isPop ? "text-[#101010]/78" : "text-[#5f4a38]"
                  }`}
                >
                  {skill.description}
                </p>
              )}

              {/* Proficiency Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider opacity-70">
                  <span>Proficiency</span>
                  <span>{skill.proficiency}%</span>
                </div>
                <div
                  className={`h-2.5 w-full overflow-hidden ${
                    isPop ? "border-2 border-[#101010] bg-[#F3F3F3]" : "rounded-full bg-[#efe5d8]"
                  }`}
                >
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${Math.max(0, Math.min(100, Number(skill.proficiency) || 0))}%`,
                      backgroundColor: isPop ? "#2457FF" : "#8d6b4e",
                    }}
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs font-bold uppercase tracking-wider opacity-55">
                  Loading linked evidence...
                </div>
              ) : totalCount === 0 ? (
                <div
                  className={`p-5 text-center text-sm ${
                    isPop
                      ? "border-2 border-dashed border-[#101010]/30 bg-[#F8FAFC] text-[#101010]/65"
                      : "rounded-xl border border-dashed border-[#7a5f47]/25 bg-[#faf6f0] text-[#6a5846]"
                  }`}
                >
                  No linked projects, certifications, or experience entries yet for this skill.
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Linked Experiences */}
                  {linked.exps.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
                        <Briefcase className="h-4 w-4 text-[#2457FF]" />
                        Experience ({linked.exps.length})
                      </h3>
                      <div className="space-y-2">
                        {linked.exps.map((exp) => (
                          <Link
                            key={exp.id}
                            href="/experience"
                            onClick={onClose}
                            className={`flex items-start justify-between gap-3 p-3 transition ${
                              isPop
                                ? "border-2 border-[#101010] bg-[#FFFFFF] hover:bg-[#FFD83D]/25"
                                : "rounded-xl border border-[#7a5f47]/15 bg-[#faf6f0] hover:bg-[#f2e7d8]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{exp.role}</p>
                              <p className="text-xs opacity-70 truncate">
                                {exp.companyName}
                                {exp.startDate
                                  ? ` · ${exp.startDate}${exp.isCurrent ? " – Present" : exp.endDate ? ` – ${exp.endDate}` : ""}`
                                  : ""}
                              </p>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 mt-0.5" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linked Certifications */}
                  {linked.certs.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
                        <Award className="h-4 w-4 text-[#FF3535]" />
                        Certifications ({linked.certs.length})
                      </h3>
                      <div className="space-y-2">
                        {linked.certs.map((cert) => (
                          <a
                            key={cert.id}
                            href={cert.credentialUrl || "/certifications"}
                            target={cert.credentialUrl ? "_blank" : undefined}
                            rel={cert.credentialUrl ? "noopener noreferrer" : undefined}
                            className={`flex items-start justify-between gap-3 p-3 transition ${
                              isPop
                                ? "border-2 border-[#101010] bg-[#FFFFFF] hover:bg-[#FFD83D]/25"
                                : "rounded-xl border border-[#7a5f47]/15 bg-[#faf6f0] hover:bg-[#f2e7d8]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{cert.title}</p>
                              <p className="text-xs opacity-70 truncate">
                                {cert.issuer}
                                {cert.issuedDate ? ` · ${cert.issuedDate}` : ""}
                              </p>
                            </div>
                            <ExternalLink className="h-4 w-4 shrink-0 opacity-60 mt-0.5" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linked Projects */}
                  {linked.projs.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
                        <FolderGit2 className="h-4 w-4 text-[#2457FF]" />
                        Projects ({linked.projs.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {linked.projs.map((proj) => (
                          <Link
                            key={proj.id}
                            href={`/projects/${proj.id}`}
                            onClick={onClose}
                            className={`flex items-center gap-3 p-2.5 transition ${
                              isPop
                                ? "border-2 border-[#101010] bg-[#FFFFFF] hover:bg-[#FFD83D]/25"
                                : "rounded-xl border border-[#7a5f47]/15 bg-[#faf6f0] hover:bg-[#f2e7d8]"
                            }`}
                          >
                            {proj.image ? (
                              <div className="relative h-12 w-14 shrink-0 overflow-hidden border border-[#101010]/20 bg-slate-100">
                                <Image
                                  src={proj.image}
                                  alt={proj.title}
                                  fill
                                  sizes="64px"
                                  className="object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex h-12 w-14 shrink-0 items-center justify-center border border-[#101010]/20 bg-slate-100">
                                <FolderGit2 className="h-5 w-5 opacity-40" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-xs sm:text-sm truncate">{proj.title}</p>
                              <p className="text-[11px] opacity-65 truncate">{proj.category}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
