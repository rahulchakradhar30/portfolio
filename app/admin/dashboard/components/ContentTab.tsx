"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutTemplate,
  Navigation,
  Plus,
  Radar,
  Save,
  Trash2,
  Type,
  Upload,
  User,
  X,
} from "lucide-react";
import { adminAPI } from "@/app/lib/adminAPI";
import { DEFAULT_SITE_COPY, getSiteCopy } from "@/app/lib/siteCopy";
import AIAssistButton from "./AIAssistButton";
import type {
  Project,
  Skill,
  Certification,
  MobileDockConfig,
  MobileDockItemConfig,
  PortfolioContent,
  RadarConfig,
  RadarKind,
  SectionVisibility,
  SiteCopy,
  StudyRoadmapItem,
  StudyRoadmapMetricType,
  StudyRoadmapStageMetric,
} from "@/app/lib/types";

type EditorSection =
  | "identity"
  | "about"
  | "copy"
  | "roadmap"
  | "radar"
  | "dock";

const SECTIONS: {
  id: EditorSection;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "identity", label: "Identity & Media", desc: "Hero, photo, resume, status", icon: User },
  { id: "about", label: "About & Stats", desc: "Manifesto, numbers, tags", icon: Type },
  { id: "copy", label: "Site Copy", desc: "Nav, labels, footer text", icon: LayoutTemplate },
  { id: "roadmap", label: "Academic Track", desc: "Education stages & scores", icon: GraduationCap },
  { id: "radar", label: "Visibility & Radar", desc: "Section toggles & picks", icon: Radar },
  { id: "dock", label: "Dock & Outro", desc: "Mobile bar & closing CTA", icon: Navigation },
];

const DEFAULT_CONTENT_STATS = [
  { label: "Major Projects", value: "3+" },
  { label: "Certifications", value: "5+" },
  { label: "Websites Published", value: "2+" },
  { label: "Success Rate", value: "90%" },
];

const DEFAULT_RADAR_CONFIG: RadarConfig = {
  enabledKinds: ["skill", "project", "certification"],
  skillIds: [],
  projectIds: [],
  certificationIds: [],
  maxSkills: 5,
  maxProjects: 3,
  maxCertifications: 3,
};

const DEFAULT_STUDY_ROADMAP: StudyRoadmapItem[] = [
  {
    id: "school",
    stage: "School",
    institution: "School Education",
    period: "Foundation Years",
    description: "Built academic fundamentals and consistent learning discipline.",
    tags: ["Basics", "Discipline", "Curiosity"],
    isHigherStudy: false,
  },
  {
    id: "high-school",
    stage: "High School",
    institution: "Secondary Education",
    period: "Higher Secondary",
    description: "Strengthened core subjects and developed problem-solving ability.",
    tags: ["Science", "Math", "Problem Solving"],
    isHigherStudy: false,
  },
  {
    id: "intermediate",
    stage: "Intermediate",
    institution: "Intermediate College",
    period: "Pre-University",
    description: "Prepared for advanced studies with structured technical focus.",
    tags: ["Pre-University", "Focus", "Preparation"],
    isHigherStudy: false,
  },
  {
    id: "university",
    stage: "Graduate / University",
    institution: "GITAM University, Bengaluru",
    period: "Current",
    description: "Building practical AI and software systems through applied projects.",
    tags: ["AI", "Engineering", "Projects"],
    isHigherStudy: false,
  },
];

const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  hero: true,
  about: true,
  roadmap: true,
  radar: true,
  skills: true,
  projects: true,
  certifications: true,
  contact: true,
};

const METRIC_LABEL_BY_TYPE: Record<StudyRoadmapMetricType, string> = {
  cgpa: "CGPA",
  ccpa: "CCPA",
  percentage: "Percentage",
  marks: "Marks",
  custom: "Metric",
};

const DEFAULT_MOBILE_DOCK_ITEMS: MobileDockItemConfig[] = [
  { id: "home", label: "Home", visible: true },
  { id: "about", label: "About", visible: false },
  { id: "roadmap", label: "Track", visible: false },
  { id: "experience", label: "Exp", visible: false },
  { id: "projects", label: "Projects", visible: true },
  { id: "skills", label: "Skills", visible: true },
  { id: "certifications", label: "Certs", visible: false },
  { id: "contact", label: "Contact", visible: false },
  { id: "proof", label: "Proof", visible: true },
  { id: "hire", label: "Hire", visible: true, highlight: true },
];

const DEFAULT_STAGE_METRIC = (roadmapItemId: string): StudyRoadmapStageMetric => ({
  roadmapItemId,
  enabled: false,
  metricType: "percentage",
  label: "Percentage",
  value: "",
});

const inputCls =
  "w-full rounded-lg border border-[var(--foreground)]/18 bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground)]/38 transition focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15 disabled:cursor-default disabled:bg-[var(--surface-soft)]/70 disabled:text-[var(--foreground)]/72 disabled:border-[var(--foreground)]/10";

const labelCls =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--foreground)]/62";

function Field({
  label,
  hint,
  className = "",
  right,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--foreground)]/62">
          {label}
        </label>
        {right}
      </div>
      {children}
      {hint && <p className="mt-1 text-[11px] text-[var(--foreground)]/50">{hint}</p>}
    </div>
  );
}

function Panel({
  title,
  description,
  right,
  children,
}: {
  title: string;
  description?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[var(--foreground)]/14 bg-[var(--surface)] overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--foreground)]/10 px-4 py-3.5 sm:px-5">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-[var(--foreground)]">{title}</h3>
          {description && (
            <p className="mt-0.5 text-xs text-[var(--foreground)]/58">{description}</p>
          )}
        </div>
        {right}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export default function ContentTab() {
  const [activeSection, setActiveSection] = useState<EditorSection>("identity");
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [roadmapTagDrafts, setRoadmapTagDrafts] = useState<Record<string, string>>({});
  const [siteCopyForm, setSiteCopyForm] = useState(DEFAULT_SITE_COPY);
  const [radarConfigForm, setRadarConfigForm] = useState<RadarConfig>(DEFAULT_RADAR_CONFIG);
  const [availableSkills, setAvailableSkills] = useState<Skill[]>([]);
  const [availableProjects, setAvailableProjects] = useState<Project[]>([]);
  const [availableCertifications, setAvailableCertifications] = useState<Certification[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const showNotice = (type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    if (type === "ok") {
      setTimeout(() => setNotice((n) => (n?.text === text ? null : n)), 3500);
    }
  };

  const normalizeRadarConfig = (input?: Partial<RadarConfig> | null): RadarConfig => ({
    enabledKinds:
      Array.isArray(input?.enabledKinds) && input!.enabledKinds.length > 0
        ? input!.enabledKinds.filter(
            (kind): kind is RadarKind =>
              kind === "skill" || kind === "project" || kind === "certification"
          )
        : DEFAULT_RADAR_CONFIG.enabledKinds,
    skillIds: Array.isArray(input?.skillIds) ? input!.skillIds.filter(Boolean) : [],
    projectIds: Array.isArray(input?.projectIds) ? input!.projectIds.filter(Boolean) : [],
    certificationIds: Array.isArray(input?.certificationIds)
      ? input!.certificationIds.filter(Boolean)
      : [],
    maxSkills: Math.min(12, Math.max(1, Number(input?.maxSkills) || DEFAULT_RADAR_CONFIG.maxSkills)),
    maxProjects: Math.min(
      12,
      Math.max(1, Number(input?.maxProjects) || DEFAULT_RADAR_CONFIG.maxProjects)
    ),
    maxCertifications: Math.min(
      12,
      Math.max(1, Number(input?.maxCertifications) || DEFAULT_RADAR_CONFIG.maxCertifications)
    ),
  });

  const normalizeStudyRoadmap = (input?: StudyRoadmapItem[] | null): StudyRoadmapItem[] => {
    if (!Array.isArray(input) || input.length === 0) return DEFAULT_STUDY_ROADMAP;
    const mapped = input
      .map((item, index) => {
        if (!item || !item.stage || !item.institution || !item.period || !item.description) {
          return null;
        }
        return {
          id: item.id || `roadmap-${index + 1}`,
          stage: item.stage,
          institution: item.institution,
          period: item.period,
          description: item.description,
          tags: Array.isArray(item.tags) ? item.tags.filter(Boolean) : [],
          isHigherStudy: Boolean(item.isHigherStudy),
        };
      })
      .filter((item): item is StudyRoadmapItem => Boolean(item));
    return mapped.length > 0 ? mapped : DEFAULT_STUDY_ROADMAP;
  };

  const normalizeSectionVisibility = (
    input?: Partial<SectionVisibility> | null
  ): SectionVisibility => ({
    hero: input?.hero !== false,
    about: input?.about !== false,
    roadmap: input?.roadmap !== false,
    radar: input?.radar !== false,
    skills: input?.skills !== false,
    projects: input?.projects !== false,
    certifications: input?.certifications !== false,
    contact: input?.contact !== false,
  });

  const normalizeStageMetrics = (
    roadmapItems: StudyRoadmapItem[],
    metrics: unknown
  ): StudyRoadmapStageMetric[] => {
    const defaults = roadmapItems.map((item) => DEFAULT_STAGE_METRIC(item.id));
    if (metrics && typeof metrics === "object" && !Array.isArray(metrics)) {
      const legacy = metrics as {
        showCgpa?: boolean;
        cgpaLabel?: string;
        cgpaValue?: string;
        showMarks?: boolean;
        marksLabel?: string;
        marksValue?: string;
      };
      const intermediateId = roadmapItems[2]?.id || roadmapItems[0]?.id;
      return defaults.map((entry) => {
        if (entry.roadmapItemId !== intermediateId) return entry;
        if (legacy.showCgpa && legacy.cgpaValue) {
          return {
            ...entry,
            enabled: true,
            metricType: "cgpa",
            label: legacy.cgpaLabel || METRIC_LABEL_BY_TYPE.cgpa,
            value: legacy.cgpaValue,
          };
        }
        if (legacy.showMarks && legacy.marksValue) {
          return {
            ...entry,
            enabled: true,
            metricType: "percentage",
            label: legacy.marksLabel || METRIC_LABEL_BY_TYPE.percentage,
            value: legacy.marksValue,
          };
        }
        return entry;
      });
    }
    if (!Array.isArray(metrics)) return defaults;

    const byId = new Map<string, StudyRoadmapStageMetric>();
    for (const item of metrics) {
      if (!item || typeof item !== "object") continue;
      const value = item as Partial<StudyRoadmapStageMetric>;
      if (!value.roadmapItemId) continue;
      const metricType: StudyRoadmapMetricType =
        value.metricType === "cgpa" ||
        value.metricType === "ccpa" ||
        value.metricType === "percentage" ||
        value.metricType === "marks" ||
        value.metricType === "custom"
          ? value.metricType
          : "percentage";
      byId.set(value.roadmapItemId, {
        roadmapItemId: value.roadmapItemId,
        enabled: Boolean(value.enabled),
        metricType,
        label: value.label?.trim() || METRIC_LABEL_BY_TYPE[metricType],
        value: value.value?.trim() || "",
      });
    }
    return roadmapItems.map((item) => byId.get(item.id) || DEFAULT_STAGE_METRIC(item.id));
  };

  const updateSiteCopyField = <K extends keyof SiteCopy>(key: K, value: SiteCopy[K]) => {
    setSiteCopyForm((prev: SiteCopy) => ({ ...prev, [key]: value }));
  };

  const loadContent = useCallback(async () => {
    try {
      const [res, skillsRes, projectsRes, certsRes] = await Promise.all([
        adminAPI.getPortfolioContent(),
        adminAPI.getSkills(),
        adminAPI.getProjects(),
        adminAPI.getCertifications(),
      ]);

      if (skillsRes.success) setAvailableSkills((skillsRes.skills as Skill[]) || []);
      if (projectsRes.success) setAvailableProjects((projectsRes.projects as Project[]) || []);
      if (certsRes.success)
        setAvailableCertifications((certsRes.certifications as Certification[]) || []);

      if (res.success && res.content) {
        const normalizedRoadmap = normalizeStudyRoadmap(res.content.studyRoadmap);
        setContent({
          ...res.content,
          instagram: res.content.instagram || "",
          linkedin: res.content.linkedin || "",
          github: res.content.github || "",
          studyRoadmapEnabled: res.content.studyRoadmapEnabled !== false,
          allowRoadmapExtension: Boolean(res.content.allowRoadmapExtension),
          studyRoadmap: normalizedRoadmap,
          studyRoadmapMetrics: normalizeStageMetrics(
            normalizedRoadmap,
            res.content.studyRoadmapMetrics
          ),
          sectionVisibility: normalizeSectionVisibility(res.content.sectionVisibility),
          aboutStats:
            Array.isArray(res.content.aboutStats) && res.content.aboutStats.length > 0
              ? res.content.aboutStats
              : DEFAULT_CONTENT_STATS,
        });
        setRoadmapTagDrafts(
          Object.fromEntries(
            normalizedRoadmap.map((item) => [item.id, (item.tags || []).join(", ")])
          )
        );
        setSiteCopyForm(getSiteCopy(res.content));
        setRadarConfigForm(normalizeRadarConfig((res.content as PortfolioContent).radarConfig));
      }
    } catch (error) {
      console.error("Error loading content:", error);
      showNotice("err", "Could not load portfolio content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const handleSave = async () => {
    if (!content) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await adminAPI.updatePortfolioContent({
        ...(content as unknown as Record<string, unknown>),
        siteCopy: siteCopyForm,
        radarConfig: radarConfigForm,
      });
      if (res.success) {
        showNotice("ok", "Changes published to your portfolio.");
        setEditMode(false);
      } else {
        showNotice("err", "Failed to save content. Please try again.");
      }
    } catch (error) {
      console.error("Error saving content:", error);
      showNotice("err", "Error saving content.");
    } finally {
      setSaving(false);
    }
  };

  const handleContentImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "bannerImage" | "profileImage" | "resumeUrl"
  ) => {
    const file = e.target.files?.[0];
    if (!file || !content) return;

    if (field === "resumeUrl") {
      if (file.type !== "application/pdf") {
        showNotice("err", "Resume must be a PDF file.");
        e.target.value = "";
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showNotice("err", "Resume file size must be 10MB or less.");
        e.target.value = "";
        return;
      }
    }

    setUploading(true);
    try {
      const res =
        field === "resumeUrl"
          ? await adminAPI.uploadResumePdf(file)
          : await adminAPI.uploadToCloudinary(file);
      if (res.success) {
        const payload = res as {
          resumeUrl?: string;
          fileUrl?: string;
          imageUrl?: string;
          content?: PortfolioContent;
        };
        const uploadedUrl =
          field === "resumeUrl"
            ? payload.resumeUrl || payload.fileUrl || payload.imageUrl
            : payload.fileUrl || payload.imageUrl;
        if (payload.content) {
          setContent(payload.content);
        } else {
          setContent({ ...content, [field]: uploadedUrl });
        }
        showNotice(
          "ok",
          field === "resumeUrl"
            ? "Resume PDF uploaded and set as active."
            : `${field === "bannerImage" ? "Banner" : "Profile"} image uploaded.`
        );
      } else {
        showNotice("err", "Upload failed. Check file format and try again.");
      }
    } catch {
      showNotice("err", "Upload error occurred.");
    } finally {
      e.target.value = "";
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-xl border border-[var(--foreground)]/10 bg-[var(--surface-soft)]" />
        <div className="h-72 animate-pulse rounded-xl border border-[var(--foreground)]/10 bg-[var(--surface-soft)]" />
      </div>
    );
  }

  const patchContent = (patch: Partial<PortfolioContent>) => {
    if (!content) return;
    setContent({ ...content, ...patch });
  };

  const extendedContent = content as
    | (PortfolioContent & {
        heroTagline?: string;
        bannerImage?: string;
        profileImage?: string;
        resumeUrl?: string;
      })
    | null;

  const dockConfig: MobileDockConfig = {
    enabled: content?.mobileDockConfig?.enabled !== false,
    items: DEFAULT_MOBILE_DOCK_ITEMS.map((def) => {
      const found = content?.mobileDockConfig?.items?.find((i) => i.id === def.id);
      return found ? { ...def, ...found } : def;
    }),
  };
  const visibleDockCount = dockConfig.items.filter((i) => i.visible).length;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Studio Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--foreground)]/14 bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-[var(--foreground)] sm:text-xl">
              Content Copy
            </h2>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                editMode
                  ? "border-amber-400/70 bg-amber-50 text-amber-800"
                  : "border-[var(--foreground)]/15 bg-[var(--surface-soft)] text-[var(--foreground)]/60"
              }`}
            >
              {editMode ? "Editing" : "Read-only"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--foreground)]/58">
            Manage homepage identity, section headings, academic track, and mobile dock.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {editMode ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditMode(false);
                  loadContent();
                }}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--foreground)]/18 bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-soft)] disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-92 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setEditMode(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--foreground)] px-4 py-2 text-xs font-bold text-[var(--surface)] hover:opacity-90"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Content
            </button>
          )}
        </div>
      </div>

      {/* Inline Toast Notice */}
      {notice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs font-semibold ${
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-rose-300 bg-rose-50 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <X className="h-4 w-4 shrink-0" />
            )}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Split Workspace: Left Section Rail (PC) / Scrollable Pills (Mobile) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[230px_1fr] lg:items-start">
        {/* Mobile Horizontal Section Switcher */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--surface)]"
                    : "border-[var(--foreground)]/14 bg-[var(--surface)] text-[var(--foreground)]/72"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {sec.label}
              </button>
            );
          })}
        </div>

        {/* Desktop Sticky Section Rail */}
        <nav
          aria-label="Content Sections"
          className="hidden lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-1 rounded-xl border border-[var(--foreground)]/14 bg-[var(--surface)] p-2"
        >
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition ${
                  active
                    ? "bg-[var(--foreground)] text-[var(--surface)]"
                    : "text-[var(--foreground)]/75 hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
                }`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold leading-tight">{sec.label}</p>
                  <p
                    className={`mt-0.5 truncate text-[10px] ${
                      active ? "text-[var(--surface)]/70" : "text-[var(--foreground)]/48"
                    }`}
                  >
                    {sec.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active Section Workspace */}
        <div className="min-w-0 space-y-5">
          {/* ══════════ 1. IDENTITY & MEDIA ══════════ */}
          {activeSection === "identity" && (
            <>
              <Panel title="Hero Identity" description="Primary headline and intro shown above the fold.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Hero Title" className="sm:col-span-2">
                    <input
                      type="text"
                      value={content?.heroTitle || ""}
                      onChange={(e) => patchContent({ heroTitle: e.target.value })}
                      disabled={!editMode}
                      placeholder="Your name or headline"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Hero Subtitle">
                    <input
                      type="text"
                      value={content?.heroSubtitle || ""}
                      onChange={(e) => patchContent({ heroSubtitle: e.target.value })}
                      disabled={!editMode}
                      placeholder="e.g., AI/ML Engineer • Full Stack Developer"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Hero Tagline">
                    <input
                      type="text"
                      value={extendedContent?.heroTagline || ""}
                      onChange={(e) => patchContent({ heroTagline: e.target.value } as Partial<PortfolioContent>)}
                      disabled={!editMode}
                      placeholder="Short positioning line"
                      className={inputCls}
                    />
                  </Field>
                </div>
              </Panel>

              <Panel
                title="Availability Status"
                description="Shown in the Hero badge and About dossier."
                right={
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--foreground)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={content?.availabilityEnabled !== false}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ availabilityEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Visible
                  </label>
                }
              >
                <div className="space-y-3">
                  <input
                    type="text"
                    value={content?.availabilityStatus || ""}
                    disabled={!editMode}
                    onChange={(e) => patchContent({ availabilityStatus: e.target.value })}
                    placeholder="Open for Select Work"
                    className={inputCls}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Open to Work",
                      "Open for Select Work",
                      "Available for Freelance",
                      "Open for Internships",
                      "Currently Busy",
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={!editMode}
                        onClick={() => patchContent({ availabilityStatus: preset })}
                        className="rounded-md border border-[var(--foreground)]/15 bg-[var(--surface-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)]/80 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </Panel>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Panel title="Profile Portrait" description="Displayed in the hero frame.">
                  <div className="flex items-center gap-4">
                    {extendedContent?.profileImage ? (
                      <Image
                        src={extendedContent.profileImage}
                        alt="Profile Preview"
                        width={76}
                        height={76}
                        className="h-[76px] w-[76px] shrink-0 rounded-full border border-[var(--foreground)]/20 object-cover"
                      />
                    ) : (
                      <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--foreground)]/25 bg-[var(--surface-soft)] text-[10px] font-medium text-[var(--foreground)]/45">
                        No image
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        type="url"
                        value={extendedContent?.profileImage || ""}
                        onChange={(e) =>
                          patchContent({ profileImage: e.target.value } as Partial<PortfolioContent>)
                        }
                        disabled={!editMode}
                        placeholder="Paste image URL..."
                        className={inputCls}
                      />
                      {editMode && (
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--foreground)]/18 bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface)]">
                            <Upload className="h-3.5 w-3.5" />
                            {uploading ? "Uploading..." : "Upload"}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploading}
                              onChange={(e) => handleContentImageUpload(e, "profileImage")}
                              className="hidden"
                            />
                          </label>
                          {extendedContent?.profileImage && (
                            <button
                              type="button"
                              onClick={() =>
                                patchContent({ profileImage: "" } as Partial<PortfolioContent>)
                              }
                              className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Panel>

                <Panel title="Resume PDF" description="Powers the Resume CTA in Hero (max 10MB).">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--foreground)]/12 bg-[var(--surface-soft)] px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                        <FileText className="h-4 w-4 text-[var(--accent)]" />
                        {extendedContent?.resumeUrl ? "Active PDF attached" : "No resume uploaded"}
                      </span>
                      {extendedContent?.resumeUrl && (
                        <a
                          href={extendedContent.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] hover:underline"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <input
                      type="url"
                      value={extendedContent?.resumeUrl || ""}
                      onChange={(e) =>
                        patchContent({ resumeUrl: e.target.value } as Partial<PortfolioContent>)
                      }
                      disabled={!editMode}
                      placeholder="Direct PDF URL..."
                      className={inputCls}
                    />
                    {editMode && (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--foreground)]/18 bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface)]">
                          <Upload className="h-3.5 w-3.5" />
                          {uploading ? "Uploading..." : "Upload PDF"}
                          <input
                            type="file"
                            accept="application/pdf"
                            disabled={uploading}
                            onChange={(e) => handleContentImageUpload(e, "resumeUrl")}
                            className="hidden"
                          />
                        </label>
                        {extendedContent?.resumeUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              patchContent({ resumeUrl: "" } as Partial<PortfolioContent>)
                            }
                            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </Panel>
              </div>

              {editMode && (
                <Panel title="Hero Banner Image" description="Optional wide background banner asset.">
                  <div className="space-y-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--foreground)]/18 bg-[var(--surface-soft)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--surface)]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? "Uploading..." : "Upload Banner Image"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploading}
                        onChange={(e) => handleContentImageUpload(e, "bannerImage")}
                        className="hidden"
                      />
                    </label>
                    {extendedContent?.bannerImage && (
                      <Image
                        src={extendedContent.bannerImage}
                        alt="Banner Preview"
                        width={900}
                        height={140}
                        className="h-32 w-full rounded-lg border border-[var(--foreground)]/12 object-cover"
                      />
                    )}
                  </div>
                </Panel>
              )}
            </>
          )}

          {/* ══════════ 2. ABOUT & STATS ══════════ */}
          {activeSection === "about" && (
            <>
              <Panel
                title="About Manifesto"
                description="Core bio paragraph shown in the About section."
                right={
                  editMode ? (
                    <AIAssistButton
                      task="content"
                      label="AI About Copy"
                      compact
                      placeholder="Write an authentic About manifesto highlighting my engineering focus..."
                      context={{ field: "About Manifesto" }}
                      currentText={content?.aboutText || ""}
                      onReplace={(val) => patchContent({ aboutText: val })}
                    />
                  ) : null
                }
              >
                <textarea
                  rows={5}
                  value={content?.aboutText || ""}
                  onChange={(e) => patchContent({ aboutText: e.target.value })}
                  disabled={!editMode}
                  placeholder="Write your portfolio bio..."
                  className={inputCls}
                />
              </Panel>

              <Panel title="Key Metrics" description="Four quick highlight stats displayed in the About section.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(content?.aboutStats || DEFAULT_CONTENT_STATS).slice(0, 4).map((stat, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[var(--foreground)]/12 bg-[var(--surface-soft)]/50 p-3 space-y-2"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--foreground)]/45">
                        Stat 0{idx + 1}
                      </span>
                      <div className="grid grid-cols-[1fr_100px] gap-2">
                        <input
                          type="text"
                          value={stat.label || ""}
                          disabled={!editMode}
                          onChange={(e) => {
                            const nextStats = [...(content?.aboutStats || DEFAULT_CONTENT_STATS)];
                            nextStats[idx] = { ...nextStats[idx], label: e.target.value };
                            patchContent({ aboutStats: nextStats });
                          }}
                          placeholder="Label"
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={stat.value || ""}
                          disabled={!editMode}
                          onChange={(e) => {
                            const nextStats = [...(content?.aboutStats || DEFAULT_CONTENT_STATS)];
                            nextStats[idx] = { ...nextStats[idx], value: e.target.value };
                            patchContent({ aboutStats: nextStats });
                          }}
                          placeholder="Value"
                          className={`${inputCls} font-bold tabular-nums`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="About Section Copy" description="Supporting headings, body paragraphs, and tags.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Badge">
                    <input
                      type="text"
                      value={siteCopyForm.aboutBadge}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutBadge", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Heading">
                    <input
                      type="text"
                      value={siteCopyForm.aboutHeading}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutHeading", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Short Title">
                    <input
                      type="text"
                      value={siteCopyForm.aboutShortTitle}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutShortTitle", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Short Copy">
                    <input
                      type="text"
                      value={siteCopyForm.aboutShortCopy}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutShortCopy", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Primary Paragraph" className="sm:col-span-2">
                    <textarea
                      rows={3}
                      value={siteCopyForm.aboutBody1}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutBody1", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Secondary Paragraph" className="sm:col-span-2">
                    <textarea
                      rows={3}
                      value={siteCopyForm.aboutBody2}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutBody2", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Footer Note" className="sm:col-span-2">
                    <input
                      type="text"
                      value={siteCopyForm.aboutFooter}
                      disabled={!editMode}
                      onChange={(e) => updateSiteCopyField("aboutFooter", e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                </div>

                <div className="mt-4 border-t border-[var(--foreground)]/10 pt-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className={labelCls}>Highlight Tags</span>
                    {editMode && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSiteCopyField("aboutTags", [...siteCopyForm.aboutTags, "New Tag"])
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--foreground)]/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--surface-soft)]"
                      >
                        <Plus className="h-3 w-3" /> Add Tag
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {siteCopyForm.aboutTags.map((tag, idx) => (
                      <div key={`about-tag-${idx}`} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={tag}
                          disabled={!editMode}
                          onChange={(e) => {
                            const nextTags = [...siteCopyForm.aboutTags];
                            nextTags[idx] = e.target.value;
                            updateSiteCopyField("aboutTags", nextTags);
                          }}
                          className={inputCls}
                        />
                        {editMode && (
                          <button
                            type="button"
                            disabled={siteCopyForm.aboutTags.length <= 1}
                            onClick={() =>
                              updateSiteCopyField(
                                "aboutTags",
                                siteCopyForm.aboutTags.filter((_, i) => i !== idx)
                              )
                            }
                            className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
            </>
          )}

          {/* ══════════ 3. SITE COPY ══════════ */}
          {activeSection === "copy" && (
            <>
              <Panel title="Header & Navigation Labels" description="Brand title and navigation item text.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {(
                    [
                      ["headerBrand", "Header Brand"],
                      ["headerHireCta", "Header CTA"],
                      ["navHome", "Home"],
                      ["navAbout", "About"],
                      ["navAcademic", "Academic"],
                      ["navRadar", "Radar"],
                      ["navSkills", "Skills"],
                      ["navProjects", "Projects"],
                      ["navHire", "Hire"],
                      ["navContact", "Contact"],
                    ] as [keyof SiteCopy, string][]
                  ).map(([key, label]) => (
                    <Field key={key} label={label}>
                      <input
                        type="text"
                        value={siteCopyForm[key] as string}
                        disabled={!editMode}
                        onChange={(e) => updateSiteCopyField(key, e.target.value)}
                        className={inputCls}
                      />
                    </Field>
                  ))}
                </div>
              </Panel>

              <Panel title="Hero Badges, CTAs & Spotlights">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Primary Badge">
                    <input type="text" value={siteCopyForm.heroBadge} disabled={!editMode} onChange={(e) => updateSiteCopyField("heroBadge", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Editorial Badge">
                    <input type="text" value={siteCopyForm.heroEditorialBadge} disabled={!editMode} onChange={(e) => updateSiteCopyField("heroEditorialBadge", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Primary Button">
                    <input type="text" value={siteCopyForm.heroCTA1} disabled={!editMode} onChange={(e) => updateSiteCopyField("heroCTA1", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Secondary Button">
                    <input type="text" value={siteCopyForm.heroCTA2} disabled={!editMode} onChange={(e) => updateSiteCopyField("heroCTA2", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Current Focus Label" className="sm:col-span-2">
                    <input type="text" value={siteCopyForm.heroCurrentFocusLabel} disabled={!editMode} onChange={(e) => updateSiteCopyField("heroCurrentFocusLabel", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Current Focus Text" className="sm:col-span-2">
                    <textarea rows={2} value={siteCopyForm.heroCurrentFocusText} disabled={!editMode} onChange={(e) => updateSiteCopyField("heroCurrentFocusText", e.target.value)} className={inputCls} />
                  </Field>
                </div>

                <div className="mt-4 border-t border-[var(--foreground)]/10 pt-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={labelCls}>Hero Spotlights</span>
                    {editMode && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSiteCopyField("heroSpotlights", [
                            ...siteCopyForm.heroSpotlights,
                            { title: "New Spotlight", copy: "" },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--foreground)]/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--surface-soft)]"
                      >
                        <Plus className="h-3 w-3" /> Add Spotlight
                      </button>
                    )}
                  </div>
                  {siteCopyForm.heroSpotlights.map((spotlight, index) => (
                    <div
                      key={`hero-spotlight-${index}`}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-[var(--foreground)]/10 bg-[var(--surface-soft)]/50 p-2.5 sm:grid-cols-[1fr_2fr_auto]"
                    >
                      <input
                        type="text"
                        value={spotlight.title}
                        disabled={!editMode}
                        onChange={(e) => {
                          const next = [...siteCopyForm.heroSpotlights];
                          next[index] = { ...next[index], title: e.target.value };
                          updateSiteCopyField("heroSpotlights", next);
                        }}
                        placeholder="Title"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={spotlight.copy}
                        disabled={!editMode}
                        onChange={(e) => {
                          const next = [...siteCopyForm.heroSpotlights];
                          next[index] = { ...next[index], copy: e.target.value };
                          updateSiteCopyField("heroSpotlights", next);
                        }}
                        placeholder="Description"
                        className={inputCls}
                      />
                      {editMode && (
                        <button
                          type="button"
                          disabled={siteCopyForm.heroSpotlights.length <= 1}
                          onClick={() =>
                            updateSiteCopyField(
                              "heroSpotlights",
                              siteCopyForm.heroSpotlights.filter((_, i) => i !== index)
                            )
                          }
                          className="rounded-lg border border-rose-200 px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="Section Headings & Labels" description="Titles, subtitles, CTAs, and empty states for Skills, Projects, Certifications, and Contact.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Skills Heading"><input type="text" value={siteCopyForm.skillsHeading} disabled={!editMode} onChange={(e) => updateSiteCopyField("skillsHeading", e.target.value)} className={inputCls} /></Field>
                  <Field label="Projects Heading"><input type="text" value={siteCopyForm.projectsHeading} disabled={!editMode} onChange={(e) => updateSiteCopyField("projectsHeading", e.target.value)} className={inputCls} /></Field>
                  <Field label="Certifications Heading"><input type="text" value={siteCopyForm.certificationsHeading} disabled={!editMode} onChange={(e) => updateSiteCopyField("certificationsHeading", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Heading"><input type="text" value={siteCopyForm.contactHeading} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactHeading", e.target.value)} className={inputCls} /></Field>
                  <Field label="Skills Subtitle"><textarea rows={2} value={siteCopyForm.skillsSubtitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("skillsSubtitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Projects Subtitle"><textarea rows={2} value={siteCopyForm.projectsSubtitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("projectsSubtitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Certifications Subtitle"><textarea rows={2} value={siteCopyForm.certificationsSubtitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("certificationsSubtitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Subtitle"><textarea rows={2} value={siteCopyForm.contactSubtitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactSubtitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Skills View More"><input type="text" value={siteCopyForm.skillsViewMore} disabled={!editMode} onChange={(e) => updateSiteCopyField("skillsViewMore", e.target.value)} className={inputCls} /></Field>
                  <Field label="Projects View More"><input type="text" value={siteCopyForm.projectsViewMore} disabled={!editMode} onChange={(e) => updateSiteCopyField("projectsViewMore", e.target.value)} className={inputCls} /></Field>
                  <Field label="Certs View More"><input type="text" value={siteCopyForm.certificationsViewMore} disabled={!editMode} onChange={(e) => updateSiteCopyField("certificationsViewMore", e.target.value)} className={inputCls} /></Field>
                  <Field label="Skills Empty State"><input type="text" value={siteCopyForm.skillsEmpty} disabled={!editMode} onChange={(e) => updateSiteCopyField("skillsEmpty", e.target.value)} className={inputCls} /></Field>
                  <Field label="Projects Empty State"><input type="text" value={siteCopyForm.projectsEmpty} disabled={!editMode} onChange={(e) => updateSiteCopyField("projectsEmpty", e.target.value)} className={inputCls} /></Field>
                  <Field label="Certs Empty State"><input type="text" value={siteCopyForm.certificationsEmpty} disabled={!editMode} onChange={(e) => updateSiteCopyField("certificationsEmpty", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Intro Title"><input type="text" value={siteCopyForm.contactIntroTitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactIntroTitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Social Prompt"><input type="text" value={siteCopyForm.contactSocialPrompt} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactSocialPrompt", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Intro Body" className="sm:col-span-2"><textarea rows={2} value={siteCopyForm.contactIntroBody} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactIntroBody", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Form Title"><input type="text" value={siteCopyForm.contactFormTitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactFormTitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Success Msg"><input type="text" value={siteCopyForm.contactSuccess} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactSuccess", e.target.value)} className={inputCls} /></Field>
                  <Field label="Contact Error Msg" className="sm:col-span-2"><input type="text" value={siteCopyForm.contactError} disabled={!editMode} onChange={(e) => updateSiteCopyField("contactError", e.target.value)} className={inputCls} /></Field>
                </div>
              </Panel>

              <Panel title="Footer & Services">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Footer Brand"><input type="text" value={siteCopyForm.footerBrand} disabled={!editMode} onChange={(e) => updateSiteCopyField("footerBrand", e.target.value)} className={inputCls} /></Field>
                  <Field label="Quick Links Heading"><input type="text" value={siteCopyForm.footerQuickLinksTitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("footerQuickLinksTitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Services Heading"><input type="text" value={siteCopyForm.footerServicesTitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("footerServicesTitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Made With Line"><input type="text" value={siteCopyForm.footerMadeWith} disabled={!editMode} onChange={(e) => updateSiteCopyField("footerMadeWith", e.target.value)} className={inputCls} /></Field>
                  <Field label="Lead Paragraph" className="sm:col-span-2"><textarea rows={2} value={siteCopyForm.footerLead} disabled={!editMode} onChange={(e) => updateSiteCopyField("footerLead", e.target.value)} className={inputCls} /></Field>
                  <Field label="Copyright Line" className="sm:col-span-2"><input type="text" value={siteCopyForm.footerCopyright} disabled={!editMode} onChange={(e) => updateSiteCopyField("footerCopyright", e.target.value)} className={inputCls} /></Field>
                </div>
                <div className="mt-4 border-t border-[var(--foreground)]/10 pt-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={labelCls}>Footer Services</span>
                    {editMode && (
                      <button
                        type="button"
                        onClick={() => updateSiteCopyField("footerServices", [...siteCopyForm.footerServices, "New service"])}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--foreground)]/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--surface-soft)]"
                      >
                        <Plus className="h-3 w-3" /> Add Service
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {siteCopyForm.footerServices.map((service, idx) => (
                      <div key={`footer-service-${idx}`} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={service}
                          disabled={!editMode}
                          onChange={(e) => {
                            const next = [...siteCopyForm.footerServices];
                            next[idx] = e.target.value;
                            updateSiteCopyField("footerServices", next);
                          }}
                          className={inputCls}
                        />
                        {editMode && (
                          <button
                            type="button"
                            disabled={siteCopyForm.footerServices.length <= 1}
                            onClick={() =>
                              updateSiteCopyField(
                                "footerServices",
                                siteCopyForm.footerServices.filter((_, i) => i !== idx)
                              )
                            }
                            className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
            </>
          )}

          {/* ══════════ 4. ACADEMIC TRACK / ROADMAP ══════════ */}
          {activeSection === "roadmap" && (
            <Panel
              title="Academic Track"
              description="Timeline stages displayed on your portfolio."
              right={
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={content?.studyRoadmapEnabled !== false}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ studyRoadmapEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Show
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(content?.allowRoadmapExtension)}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ allowRoadmapExtension: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Allow Higher Studies
                  </label>
                </div>
              }
            >
              <div className="space-y-4">
                {(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP).map((item, idx) => {
                  const stageMetrics = Array.isArray(content?.studyRoadmapMetrics)
                    ? content.studyRoadmapMetrics
                    : (content?.studyRoadmap || DEFAULT_STUDY_ROADMAP).map((entry) =>
                        DEFAULT_STAGE_METRIC(entry.id)
                      );
                  const currentMetric =
                    stageMetrics.find((m) => m.roadmapItemId === item.id) ||
                    DEFAULT_STAGE_METRIC(item.id);
                  const updateStageMetric = (patch: Partial<StudyRoadmapStageMetric>) => {
                    const merged = { ...currentMetric, ...patch };
                    const nextMetrics = (content?.studyRoadmap || DEFAULT_STUDY_ROADMAP).map(
                      (entry) =>
                        entry.id === item.id
                          ? merged
                          : stageMetrics.find((m) => m.roadmapItemId === entry.id) ||
                            DEFAULT_STAGE_METRIC(entry.id)
                    );
                    patchContent({ studyRoadmapMetrics: nextMetrics });
                  };

                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className="rounded-xl border border-[var(--foreground)]/14 bg-[var(--surface-soft)]/35 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--foreground)]/10 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--foreground)] text-[10px] font-bold text-[var(--surface)] tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="text-sm font-bold text-[var(--foreground)]">
                            {item.stage || `Stage ${idx + 1}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]/75 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(item.isHigherStudy)}
                              disabled={!editMode}
                              onChange={(e) => {
                                const next = [...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP)];
                                next[idx] = { ...next[idx], isHigherStudy: e.target.checked };
                                patchContent({ studyRoadmap: next });
                              }}
                              className="h-3.5 w-3.5 accent-[var(--accent)]"
                            />
                            Higher Study
                          </label>
                          {editMode && (
                            <button
                              type="button"
                              disabled={(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP).length <= 1}
                              onClick={() => {
                                const nextItems = (content?.studyRoadmap || DEFAULT_STUDY_ROADMAP).filter(
                                  (_, index) => index !== idx
                                );
                                const nextMetrics = (content?.studyRoadmapMetrics || []).filter(
                                  (m) => m.roadmapItemId !== item.id
                                );
                                setRoadmapTagDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[item.id];
                                  return next;
                                });
                                patchContent({
                                  studyRoadmap: nextItems,
                                  studyRoadmapMetrics: nextMetrics,
                                });
                              }}
                              className="rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="Stage Name">
                          <input
                            type="text"
                            value={item.stage}
                            disabled={!editMode}
                            onChange={(e) => {
                              const next = [...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP)];
                              next[idx] = { ...next[idx], stage: e.target.value };
                              patchContent({ studyRoadmap: next });
                            }}
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Period">
                          <input
                            type="text"
                            value={item.period}
                            disabled={!editMode}
                            onChange={(e) => {
                              const next = [...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP)];
                              next[idx] = { ...next[idx], period: e.target.value };
                              patchContent({ studyRoadmap: next });
                            }}
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Institution" className="sm:col-span-2">
                          <input
                            type="text"
                            value={item.institution}
                            disabled={!editMode}
                            onChange={(e) => {
                              const next = [...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP)];
                              next[idx] = { ...next[idx], institution: e.target.value };
                              patchContent({ studyRoadmap: next });
                            }}
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Description" className="sm:col-span-2">
                          <textarea
                            rows={2}
                            value={item.description}
                            disabled={!editMode}
                            onChange={(e) => {
                              const next = [...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP)];
                              next[idx] = { ...next[idx], description: e.target.value };
                              patchContent({ studyRoadmap: next });
                            }}
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Tags (comma-separated)" className="sm:col-span-2">
                          <input
                            type="text"
                            value={roadmapTagDrafts[item.id] ?? (item.tags || []).join(", ")}
                            disabled={!editMode}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setRoadmapTagDrafts((prev) => ({ ...prev, [item.id]: raw }));
                              const next = [...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP)];
                              next[idx] = {
                                ...next[idx],
                                tags: raw
                                  .split(",")
                                  .map((t) => t.trim())
                                  .filter(Boolean),
                              };
                              patchContent({ studyRoadmap: next });
                            }}
                            className={inputCls}
                          />
                        </Field>
                      </div>

                      <div className="rounded-lg border border-[var(--foreground)]/10 bg-[var(--surface)] p-3">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--foreground)]/50">
                          Stage Score / Metric
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                          <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--foreground)]/12 px-3 py-2 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(currentMetric.enabled)}
                              disabled={!editMode}
                              onChange={(e) => updateStageMetric({ enabled: e.target.checked })}
                              className="h-3.5 w-3.5 accent-[var(--accent)]"
                            />
                            Show Score
                          </label>
                          <select
                            value={currentMetric.metricType}
                            disabled={!editMode}
                            onChange={(e) => {
                              const t = e.target.value as StudyRoadmapMetricType;
                              updateStageMetric({ metricType: t, label: METRIC_LABEL_BY_TYPE[t] });
                            }}
                            className={inputCls}
                          >
                            <option value="cgpa">CGPA</option>
                            <option value="ccpa">CCPA</option>
                            <option value="percentage">Percentage</option>
                            <option value="marks">Marks</option>
                            <option value="custom">Custom</option>
                          </select>
                          <input
                            type="text"
                            value={currentMetric.label}
                            disabled={!editMode}
                            onChange={(e) => updateStageMetric({ label: e.target.value })}
                            placeholder="Label"
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={currentMetric.value}
                            disabled={!editMode}
                            onChange={(e) => updateStageMetric({ value: e.target.value })}
                            placeholder="e.g., 9.1 / 10"
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {editMode && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextItem: StudyRoadmapItem = {
                        id: `roadmap-${Date.now()}`,
                        stage: "Higher Study",
                        institution: "",
                        period: "",
                        description: "",
                        tags: [],
                        isHigherStudy: true,
                      };
                      const nextItems = [
                        ...(content?.studyRoadmap || DEFAULT_STUDY_ROADMAP),
                        nextItem,
                      ];
                      const nextMetrics = [
                        ...(content?.studyRoadmapMetrics ||
                          (content?.studyRoadmap || DEFAULT_STUDY_ROADMAP).map((entry) =>
                            DEFAULT_STAGE_METRIC(entry.id)
                          )),
                        DEFAULT_STAGE_METRIC(nextItem.id),
                      ];
                      setRoadmapTagDrafts((prev) => ({ ...prev, [nextItem.id]: "" }));
                      patchContent({
                        studyRoadmap: nextItems,
                        studyRoadmapMetrics: nextMetrics,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[var(--foreground)]/25 px-4 py-2.5 text-xs font-bold text-[var(--foreground)]/80 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Roadmap Stage
                  </button>
                )}
              </div>
            </Panel>
          )}

          {/* ══════════ 5. VISIBILITY & RADAR ══════════ */}
          {activeSection === "radar" && (
            <>
              <Panel
                title="Homepage Section Visibility"
                description="Quickly turn sections on or off on the public homepage."
              >
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { key: "hero", label: "Hero" },
                    { key: "about", label: "About" },
                    { key: "roadmap", label: "Academic Track" },
                    { key: "radar", label: "Radar" },
                    { key: "skills", label: "Skills" },
                    { key: "projects", label: "Projects" },
                    { key: "certifications", label: "Certifications" },
                    { key: "contact", label: "Contact" },
                  ].map((item) => {
                    const checked = Boolean(
                      content?.sectionVisibility?.[item.key as keyof SectionVisibility] ??
                        DEFAULT_SECTION_VISIBILITY[item.key as keyof SectionVisibility]
                    );
                    return (
                      <label
                        key={item.key}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold cursor-pointer transition ${
                          checked
                            ? "border-[var(--foreground)]/40 bg-[var(--surface-soft)] text-[var(--foreground)]"
                            : "border-[var(--foreground)]/12 bg-[var(--surface)] text-[var(--foreground)]/50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!editMode}
                          onChange={(e) =>
                            patchContent({
                              sectionVisibility: {
                                ...(content?.sectionVisibility || DEFAULT_SECTION_VISIBILITY),
                                [item.key]: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span className="truncate">{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </Panel>

              <Panel title="Radar Copy & Picks" description="Labels and highlighted items for the Radar section.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Radar Badge"><input type="text" value={siteCopyForm.radarBadge} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarBadge", e.target.value)} className={inputCls} /></Field>
                  <Field label="Radar Heading"><input type="text" value={siteCopyForm.radarHeading} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarHeading", e.target.value)} className={inputCls} /></Field>
                  <Field label="Radar Subtitle" className="sm:col-span-2"><textarea rows={2} value={siteCopyForm.radarSubtitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarSubtitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Feature Title"><input type="text" value={siteCopyForm.radarFeatureTitle} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarFeatureTitle", e.target.value)} className={inputCls} /></Field>
                  <Field label="Feature Copy"><input type="text" value={siteCopyForm.radarFeatureCopy} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarFeatureCopy", e.target.value)} className={inputCls} /></Field>
                  <Field label="Explore Skills CTA"><input type="text" value={siteCopyForm.radarExploreSkills} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarExploreSkills", e.target.value)} className={inputCls} /></Field>
                  <Field label="See Projects CTA"><input type="text" value={siteCopyForm.radarSeeProjects} disabled={!editMode} onChange={(e) => updateSiteCopyField("radarSeeProjects", e.target.value)} className={inputCls} /></Field>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {[
                    {
                      title: "Skills",
                      items: availableSkills,
                      selected: radarConfigForm.skillIds,
                      key: "skillIds" as const,
                    },
                    {
                      title: "Projects",
                      items: availableProjects,
                      selected: radarConfigForm.projectIds,
                      key: "projectIds" as const,
                    },
                    {
                      title: "Certifications",
                      items: availableCertifications,
                      selected: radarConfigForm.certificationIds,
                      key: "certificationIds" as const,
                    },
                  ].map((group) => (
                    <div
                      key={group.key}
                      className="rounded-lg border border-[var(--foreground)]/12 bg-[var(--surface-soft)]/35 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--foreground)]">
                          {group.title} ({group.selected.length})
                        </span>
                        <button
                          type="button"
                          disabled={!editMode}
                          onClick={() =>
                            setRadarConfigForm((prev) => ({ ...prev, [group.key]: [] }))
                          }
                          className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] hover:underline disabled:opacity-40"
                        >
                          Auto
                        </button>
                      </div>
                      <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                        {group.items.map((item) => {
                          const isChecked = group.selected.includes(item.id);
                          return (
                            <label
                              key={item.id}
                              className="flex items-center gap-2 rounded-md px-1.5 py-1 text-xs text-[var(--foreground)]/80 hover:bg-[var(--surface)] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                disabled={!editMode}
                                checked={isChecked}
                                onChange={(e) => {
                                  const nextIds = e.target.checked
                                    ? [...group.selected, item.id]
                                    : group.selected.filter((id) => id !== item.id);
                                  setRadarConfigForm((prev) => ({ ...prev, [group.key]: nextIds }));
                                }}
                                className="h-3.5 w-3.5 shrink-0 accent-[var(--accent)]"
                              />
                              <span className="truncate">{item.title}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          )}

          {/* ══════════ 6. MOBILE DOCK & CLOSING OUTRO ══════════ */}
          {activeSection === "dock" && (
            <>
              <Panel
                title="Mobile Floating Navbar (Bottom Dock)"
                description={`Pick items shown in the mobile dock (${visibleDockCount} visible — 4 to 5 recommended).`}
                right={
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dockConfig.enabled}
                      disabled={!editMode}
                      onChange={(e) =>
                        patchContent({
                          mobileDockConfig: { ...dockConfig, enabled: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Show Dock
                  </label>
                }
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {dockConfig.items.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-3 space-y-2 transition ${
                        item.visible
                          ? "border-[var(--foreground)]/40 bg-[var(--surface)]"
                          : "border-[var(--foreground)]/10 bg-[var(--surface-soft)]/60 opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.visible}
                            disabled={!editMode}
                            onChange={(e) =>
                              patchContent({
                                mobileDockConfig: {
                                  ...dockConfig,
                                  items: dockConfig.items.map((i) =>
                                    i.id === item.id ? { ...i, visible: e.target.checked } : i
                                  ),
                                },
                              })
                            }
                            className="h-3.5 w-3.5 accent-[var(--accent)]"
                          />
                          {item.id}
                        </label>
                        <button
                          type="button"
                          disabled={!editMode || !item.visible}
                          onClick={() =>
                            patchContent({
                              mobileDockConfig: {
                                ...dockConfig,
                                items: dockConfig.items.map((i) => ({
                                  ...i,
                                  highlight: i.id === item.id,
                                })),
                              },
                            })
                          }
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border transition disabled:opacity-35 ${
                            item.highlight
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-[var(--foreground)]/18 text-[var(--foreground)]/60 hover:border-[var(--accent)]"
                          }`}
                        >
                          {item.highlight ? "CTA" : "Set CTA"}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.label}
                        disabled={!editMode}
                        maxLength={12}
                        onChange={(e) =>
                          patchContent({
                            mobileDockConfig: {
                              ...dockConfig,
                              items: dockConfig.items.map((i) =>
                                i.id === item.id ? { ...i, label: e.target.value } : i
                              ),
                            },
                          })
                        }
                        className={inputCls}
                      />
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel
                title="Final Closing Statement"
                description="Bottom closing banner and call-to-action displayed across the portfolio."
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Badge Label">
                    <input
                      type="text"
                      value={content?.closingBadge || ""}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ closingBadge: e.target.value })}
                      placeholder="FIN. / CLOSING STATEMENT"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="CTA Button Label">
                    <input
                      type="text"
                      value={content?.closingCtaLabel || ""}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ closingCtaLabel: e.target.value })}
                      placeholder="Start a Conversation"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Main Heading">
                    <input
                      type="text"
                      value={content?.closingHeading || ""}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ closingHeading: e.target.value })}
                      placeholder="MAKE IT"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Highlighted Word (Typewriter)">
                    <input
                      type="text"
                      value={content?.closingHighlight || ""}
                      disabled={!editMode}
                      onChange={(e) => patchContent({ closingHighlight: e.target.value })}
                      placeholder="UNFORGETTABLE."
                      className={inputCls}
                    />
                  </Field>
                </div>
              </Panel>
            </>
          )}

          {/* Bottom Save Action Bar when Editing */}
          {editMode && (
            <div className="flex flex-col-reverse gap-2 rounded-xl border border-[var(--foreground)]/14 bg-[var(--surface)] p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-[var(--foreground)]/55">
                Unsaved edits apply across all sections once you click Save Changes.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(false);
                    loadContent();
                  }}
                  disabled={saving}
                  className="rounded-lg border border-[var(--foreground)]/18 px-3.5 py-2 text-xs font-semibold hover:bg-[var(--surface-soft)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:opacity-92 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
