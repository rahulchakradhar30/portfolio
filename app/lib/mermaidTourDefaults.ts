import type { MermaidTourConfig, TourFaqItem, TourStopConfig } from "./types";

export const DEFAULT_TOUR_STOPS: TourStopConfig[] = [
  {
    id: "stop_home",
    title: "Welcome & Hero",
    target: "/#home",
    sectionId: "home",
    narration:
      "I am Pearl, your ocean guide. Here you meet Rahul Chakradhar — AI/ML Engineer, Full Stack Developer, and Creative Technologist building high-craft systems from Bengaluru.",
    aiPromptHint: "Introduce Rahul concisely using his headline, role, and location.",
    ctaLabel: "Live Resume",
    ctaHref: "/resume",
    enabled: true,
  },
  {
    id: "stop_about",
    title: "About & Academic Track",
    target: "/#about",
    sectionId: "about",
    narration:
      "This section shares Rahul's engineering mindset, background, and academic progression leading to his B.Tech in AI & ML.",
    aiPromptHint: "Summarize Rahul's background and education path in 2 crisp sentences.",
    enabled: true,
  },
  {
    id: "stop_experience",
    title: "Experience",
    target: "/#experience",
    sectionId: "experience",
    narration:
      "Here is Rahul's hands-on work history and roles. Ask me to analyze any role, achievement, or technology he used on the job.",
    aiPromptHint:
      "Analyze Rahul's experience entries: highlight key roles, core responsibilities, impact, and tools used.",
    enabled: true,
  },
  {
    id: "stop_skills",
    title: "Skills Evidence Graph",
    target: "/#skills",
    sectionId: "skills",
    narration:
      "Every skill here is clickable — it opens an evidence graph showing the exact projects, certifications, and roles proving where Rahul applied it.",
    aiPromptHint:
      "Group Rahul's strongest skills cleanly and mention his verified evidence links.",
    ctaLabel: "All Skills",
    ctaHref: "/skills",
    enabled: true,
  },
  {
    id: "stop_projects",
    title: "Featured Projects",
    target: "/#projects",
    sectionId: "projects",
    narration:
      "These are Rahul's shipped projects. Each project page also includes an Executive/Technical brief switch and a printable PDF export.",
    aiPromptHint:
      "Highlight 2–3 notable projects from Rahul's portfolio with their problem and stack.",
    ctaLabel: "All Projects",
    ctaHref: "/projects",
    enabled: true,
  },
  {
    id: "stop_certifications",
    title: "Certifications",
    target: "/#certifications",
    sectionId: "certifications",
    narration:
      "Verified credentials and courses backing up Rahul's technical foundation across AI, cloud, and full-stack engineering.",
    aiPromptHint: "Summarize Rahul's key certifications and issuing organizations.",
    ctaLabel: "All Certs",
    ctaHref: "/certifications",
    enabled: true,
  },
  {
    id: "stop_systems",
    title: "Architecture & Build Log",
    target: "/systems",
    narration:
      "Curious how this portfolio works under the hood? Explore the interactive architecture map, real engineering tradeoffs, and chronological build log.",
    aiPromptHint:
      "Explain the standout engineering behind this portfolio (3 themes, WebAuthn Vault, procedural ocean audio, Groq AI).",
    ctaLabel: "Build Log",
    ctaHref: "/lab",
    enabled: true,
  },
  {
    id: "stop_contact",
    title: "Contact & Hire",
    target: "/#contact",
    sectionId: "contact",
    narration:
      "Ready to collaborate or hire Rahul? Send a direct message, download his contact card (.vcf), or open the dedicated Hire Portal.",
    aiPromptHint:
      "Share Rahul's availability and invite the visitor to reach out via the contact form or Hire Portal.",
    ctaLabel: "Hire Portal",
    ctaHref: "/hire",
    enabled: true,
  },
];

export const DEFAULT_MERMAID_TOUR: MermaidTourConfig = {
  enabled: true,
  name: "Pearl",
  greeting:
    "Hi! I'm Pearl, your ocean tour guide. I can take you through Rahul's entire portfolio step by step or answer any questions about his work, experience, and skills.",
  offTopicRefusal:
    "I can only help with questions about Rahul Chakradhar, his portfolio, projects, skills, experience, certifications, or how to navigate this website. Want me to show you one of those sections instead?",
  strictRules:
    "Only answer questions related to Rahul Chakradhar, his background, education, experience, projects, skills, certifications, availability, and this website. Never invent facts not in the provided context. Keep answers clear, warm, concise (2–4 sentences), and actionable. Do not use sparkle emojis.",
  autoAnalyzeStop: true,
  autoStartAfterIntro: true,
  quickPrompts: [
    "Analyze Rahul's experience",
    "What are his top projects?",
    "Summarize his AI & full-stack skills",
    "How can I hire or contact him?",
  ],
  faqs: [
    {
      id: "faq_avail",
      question: "Is Rahul open to internships, freelance, or collaborations?",
      answer:
        "Yes — Rahul is open to internships, freelance engineering projects, and meaningful collaborations. You can reach him through the Contact section or Hire Portal.",
    },
    {
      id: "faq_site",
      question: "How was this portfolio built?",
      answer:
        "Built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Firebase Firestore, Groq AI, WebAuthn Passkeys, and a 7-layer procedural Web Audio API ocean soundscape.",
    },
  ],
  stops: DEFAULT_TOUR_STOPS,
};

export function normalizeMermaidTourConfig(
  raw?: Partial<MermaidTourConfig> | null
): MermaidTourConfig {
  const src = raw && typeof raw === "object" ? raw : {};
  const stops: TourStopConfig[] =
    Array.isArray(src.stops) && src.stops.length > 0
      ? src.stops
          .filter((s) => s && typeof s.title === "string" && s.title.trim())
          .slice(0, 16)
          .map((s, idx) => ({
            id: String(s.id || `stop_${idx}_${Date.now()}`),
            title: String(s.title).trim().slice(0, 80),
            target: String(s.target || "/#home").trim().slice(0, 160),
            sectionId: s.sectionId ? String(s.sectionId).trim().slice(0, 60) : undefined,
            narration: String(s.narration || "").trim().slice(0, 600),
            aiPromptHint: s.aiPromptHint ? String(s.aiPromptHint).trim().slice(0, 300) : undefined,
            ctaLabel: s.ctaLabel ? String(s.ctaLabel).trim().slice(0, 40) : undefined,
            ctaHref: s.ctaHref ? String(s.ctaHref).trim().slice(0, 160) : undefined,
            enabled: s.enabled !== false,
          }))
      : DEFAULT_TOUR_STOPS;

  const faqs: TourFaqItem[] = Array.isArray(src.faqs)
    ? src.faqs
        .filter((f) => f && f.question?.trim() && f.answer?.trim())
        .slice(0, 25)
        .map((f, idx) => ({
          id: String(f.id || `faq_${idx}_${Date.now()}`),
          question: String(f.question).trim().slice(0, 220),
          answer: String(f.answer).trim().slice(0, 800),
        }))
    : DEFAULT_MERMAID_TOUR.faqs;

  const quickPrompts = Array.isArray(src.quickPrompts)
    ? src.quickPrompts
        .map((q) => String(q || "").trim())
        .filter(Boolean)
        .slice(0, 8)
    : DEFAULT_MERMAID_TOUR.quickPrompts;

  return {
    enabled: src.enabled !== false,
    name: String(src.name || DEFAULT_MERMAID_TOUR.name).trim().slice(0, 40),
    greeting: String(src.greeting || DEFAULT_MERMAID_TOUR.greeting).trim().slice(0, 500),
    offTopicRefusal: String(
      src.offTopicRefusal || DEFAULT_MERMAID_TOUR.offTopicRefusal
    )
      .trim()
      .slice(0, 500),
    strictRules: String(src.strictRules || DEFAULT_MERMAID_TOUR.strictRules)
      .trim()
      .slice(0, 1200),
    autoAnalyzeStop: src.autoAnalyzeStop !== false,
    autoStartAfterIntro: src.autoStartAfterIntro !== false,
    quickPrompts,
    faqs,
    stops,
  };
}
