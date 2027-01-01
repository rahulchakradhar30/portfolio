import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/app/lib/firebaseAdmin";
import serverFirebaseHelpers from "@/app/lib/firebaseServer";
import { callGroqChat } from "@/app/lib/groq";
import { normalizeMermaidTourConfig } from "@/app/lib/mermaidTourDefaults";
import { enforceRateLimit } from "@/app/lib/rateLimit";
import type {
  AIProfile,
  Certification,
  ExperienceItem,
  PortfolioContent,
  Project,
  Skill,
} from "@/app/lib/types";

export const dynamic = "force-dynamic";

function stripHtml(input: string): string {
  return String(input || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildPortfolioDigest(data: {
  content: PortfolioContent | null;
  experiences: ExperienceItem[];
  projects: Project[];
  skills: Skill[];
  certifications: Certification[];
}): string {
  const { content, experiences, projects, skills, certifications } = data;
  const lines: string[] = [];

  lines.push(`NAME: ${content?.heroTitle || "Rahul Chakradhar Perepogu"}`);
  lines.push(
    `ROLE: ${
      content?.heroSubtitle ||
      "AI/ML Engineer, Full Stack Developer & Creative Technologist"
    }`
  );
  lines.push(`LOCATION: ${content?.location || "Bengaluru, Karnataka"}`);
  if (content?.aboutText) {
    lines.push(`ABOUT: ${stripHtml(content.aboutText).slice(0, 500)}`);
  }
  if (content?.studyRoadmap?.length) {
    lines.push("EDUCATION:");
    for (const r of content.studyRoadmap.slice(0, 5)) {
      lines.push(`- ${r.stage} | ${r.institution} (${r.period})`);
    }
  }
  if (experiences.length) {
    lines.push("EXPERIENCE:");
    for (const e of experiences.slice(0, 8)) {
      lines.push(
        `- ${e.role} @ ${e.companyName} (${e.startDate} to ${
          e.isCurrent ? "Present" : e.endDate
        }): ${stripHtml(e.shortDescription || e.detailedDescription || "").slice(
          0,
          260
        )}${e.skills?.length ? ` | Skills: ${e.skills.slice(0, 6).join(", ")}` : ""}`
      );
    }
  }
  if (projects.length) {
    lines.push("PROJECTS:");
    for (const p of projects.slice(0, 12)) {
      lines.push(
        `- ${p.title} (${p.category || "Project"}): ${stripHtml(
          p.description || ""
        ).slice(0, 220)}${
          p.tech?.length ? ` | Tech: ${p.tech.slice(0, 6).join(", ")}` : ""
        }`
      );
    }
  }
  if (skills.length) {
    lines.push(
      `SKILLS: ${skills
        .slice(0, 28)
        .map((s) => s.title)
        .join(", ")}`
    );
  }
  if (certifications.length) {
    lines.push("CERTIFICATIONS:");
    for (const c of certifications.slice(0, 12)) {
      lines.push(`- ${c.title}${c.issuer ? ` (${c.issuer})` : ""}`);
    }
  }

  lines.push(
    "SITE PAGES: / (Home), /projects (All Projects), /skills (Skills Graph), /certifications (Certifications), /resume (Live Printable Resume), /systems (Architecture Map), /lab (Build Log), /now (Current Focus), /proof-mode (Interactive Proofs), /hire (Hire Portal)."
  );

  return lines.join("\n");
}

function detectQuickAction(question: string): { label: string; href: string } | null {
  const q = question.toLowerCase();
  if (q.includes("resume") || q.includes("cv")) {
    return { label: "Open Live Resume", href: "/resume" };
  }
  if (q.includes("hire") || q.includes("freelance") || q.includes("contact") || q.includes("email")) {
    return { label: "Open Hire Portal", href: "/hire" };
  }
  if (q.includes("project") || q.includes("built") || q.includes("portfolio work")) {
    return { label: "Browse Projects", href: "/projects" };
  }
  if (q.includes("experience") || q.includes("job") || q.includes("intern") || q.includes("work history")) {
    return { label: "Jump to Experience", href: "/#experience" };
  }
  if (q.includes("skill") || q.includes("tech") || q.includes("stack")) {
    return { label: "Explore Skills Graph", href: "/skills" };
  }
  if (q.includes("cert")) {
    return { label: "View Certifications", href: "/certifications" };
  }
  if (q.includes("architect") || q.includes("how was this") || q.includes("system")) {
    return { label: "Open Architecture Map", href: "/systems" };
  }
  return null;
}

export async function POST(request: NextRequest) {
  const limit = enforceRateLimit({
    request,
    scope: "public-tour-chat",
    max: 24,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  try {
    const body = (await request.json()) as {
      mode?: "analyze_stop" | "qa";
      question?: string;
      stopTitle?: string;
      stopNarration?: string;
      stopHint?: string;
      history?: { role: "user" | "assistant"; content: string }[];
    };

    const mode = body.mode === "analyze_stop" ? "analyze_stop" : "qa";
    const question = String(body.question || "").trim().slice(0, 600);

    // Fetch live AI training profile + portfolio context in parallel
    const db = getAdminDb();
    const [aiDoc, content, experiences, projects, skills, certifications] =
      await Promise.all([
        db.collection("site_settings").doc("ai_profile").get().catch(() => null),
        serverFirebaseHelpers.getPortfolioContent().catch(() => null),
        serverFirebaseHelpers.getVisibleExperiences().catch(() => []),
        serverFirebaseHelpers.getAllProjects().catch(() => []),
        serverFirebaseHelpers.getAllSkills().catch(() => []),
        serverFirebaseHelpers.getAllCertifications().catch(() => []),
      ]);

    const storedAi = aiDoc?.exists ? (aiDoc.data() as Partial<AIProfile>) : {};
    const tour = normalizeMermaidTourConfig(storedAi.mermaidTour);

    const faqContext = tour.faqs.length
      ? `\nVERIFIED FAQS:\n${tour.faqs
          .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
          .join("\n")}`
      : "";

    const digest = buildPortfolioDigest({
      content: content as PortfolioContent | null,
      experiences: experiences as ExperienceItem[],
      projects: projects as Project[],
      skills: skills as Skill[],
      certifications: certifications as Certification[],
    });

    const systemPrompt = [
      `You are ${tour.name}, the ocean mermaid tour guide on Rahul Chakradhar's portfolio website.`,
      tour.strictRules,
      storedAi.customInstructions ? `ADMIN STYLE NOTES: ${storedAi.customInstructions}` : "",
      `If the user asks anything unrelated to Rahul Chakradhar or this website, reply ONLY with: "${tour.offTopicRefusal}"`,
      `Never use the sparkle emoji or reveal internal admin/security credentials.`,
      `\nPORTFOLIO DATA:\n${digest}${faqContext}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
    ];

    if (mode === "analyze_stop") {
      const prompt = [
        `The visitor just arrived at the "${body.stopTitle || "Portfolio"}" section.`,
        body.stopHint ? `Focus: ${body.stopHint}` : "",
        `Give a crisp, insightful 2–3 sentence analysis grounded ONLY in the portfolio data above. Invite them to ask a follow-up question.`,
      ]
        .filter(Boolean)
        .join(" ");
      messages.push({ role: "user", content: prompt });
    } else {
      if (!question) {
        return NextResponse.json(
          { success: false, error: "Please enter a question." },
          { status: 400 }
        );
      }

      const safeHistory = Array.isArray(body.history)
        ? body.history
            .filter(
              (m) =>
                m &&
                (m.role === "user" || m.role === "assistant") &&
                typeof m.content === "string"
            )
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content.slice(0, 500) }))
        : [];

      messages.push(...safeHistory);
      messages.push({
        role: "user",
        content: body.stopTitle
          ? `[Currently viewing: ${body.stopTitle}] ${question}`
          : question,
      });
    }

    const result = await callGroqChat({
      messages,
      temperature: mode === "analyze_stop" ? 0.55 : 0.45,
      maxTokens: 280,
    });

    const answer = result.ok
      ? result.content
      : body.stopNarration || tour.greeting;

    return NextResponse.json(
      {
        success: true,
        answer,
        source: result.ok ? "groq" : "fallback",
        suggestedAction: mode === "qa" ? detectQuickAction(question) : null,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API] POST /api/tour-chat failed:", err);
    return NextResponse.json(
      {
        success: true,
        answer:
          "I'm having a quick wave delay right now — try exploring the sections directly or ask again in a moment!",
        source: "fallback",
        suggestedAction: null,
      },
      { status: 200 }
    );
  }
}
