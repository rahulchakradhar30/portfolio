import { NextRequest, NextResponse } from 'next/server';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { getAdminDb } from '@/app/lib/firebaseAdmin';
import { sanitizeRichHtml } from '@/app/lib/sanitizeRichHtml';
import {
  DEFAULT_AI_PROFILE,
  buildAIProfileSystemBlock,
  callGroqChat,
  isGroqConfigured,
  toneInstruction,
} from '@/app/lib/groq';
import type { AIAssistTask, AIProfile, AITone } from '@/app/lib/types';

async function loadAIProfile(): Promise<AIProfile> {
  try {
    const db = getAdminDb();
    const doc = await db.collection('site_settings').doc('ai_profile').get();
    if (!doc.exists) return DEFAULT_AI_PROFILE;
    const stored = doc.data() as Partial<AIProfile>;
    return {
      ...DEFAULT_AI_PROFILE,
      ...stored,
      examples: Array.isArray(stored.examples) ? stored.examples : [],
      promptLibrary: Array.isArray(stored.promptLibrary) ? stored.promptLibrary : DEFAULT_AI_PROFILE.promptLibrary,
    };
  } catch {
    return DEFAULT_AI_PROFILE;
  }
}

async function loadPortfolioContextSummary(): Promise<string> {
  try {
    const db = getAdminDb();
    const [projectsSnap, skillsSnap, expSnap, certsSnap, contentDoc] = await Promise.all([
      db.collection('projects').limit(12).get(),
      db.collection('skills').limit(25).get(),
      db.collection('experiences').limit(10).get(),
      db.collection('certifications').limit(12).get(),
      db.collection('portfolio').doc('content').get().catch(() => null),
    ]);

    const lines: string[] = [];

    if (contentDoc && contentDoc.exists) {
      const c = contentDoc.data() || {};
      const bio = [c.name, c.role || c.tagline, c.bio || c.about || c.description]
        .filter(Boolean)
        .join(' — ');
      if (bio) lines.push(`PROFILE: ${String(bio).slice(0, 400)}`);
      const links = [
        c.github ? `GitHub: ${c.github}` : '',
        c.linkedin ? `LinkedIn: ${c.linkedin}` : '',
        c.location ? `Location: ${c.location}` : '',
      ].filter(Boolean);
      if (links.length) lines.push(`LINKS: ${links.join(' | ')}`);
    }

    if (!skillsSnap.empty) {
      const skills = skillsSnap.docs
        .map((d) => {
          const s = d.data();
          return s.title ? `${s.title}${s.proficiency ? ` (${s.proficiency}%)` : ''}` : '';
        })
        .filter(Boolean);
      if (skills.length) lines.push(`SKILLS: ${skills.join(', ')}`);
    }

    if (!projectsSnap.empty) {
      const projects = projectsSnap.docs
        .map((d) => {
          const p = d.data();
          const tech = Array.isArray(p.tech) ? p.tech.slice(0, 6).join(', ') : '';
          return `- ${p.title || 'Untitled'}${tech ? ` [${tech}]` : ''}: ${String(p.description || '').slice(0, 120)}`;
        })
        .join('\n');
      lines.push(`PROJECTS:\n${projects}`);
    }

    if (!expSnap.empty) {
      const exps = expSnap.docs
        .map((d) => {
          const e = d.data();
          return `- ${e.role || e.title || 'Role'} at ${e.company || 'Company'} (${e.period || e.duration || ''})`;
        })
        .join('\n');
      lines.push(`EXPERIENCE:\n${exps}`);
    }

    if (!certsSnap.empty) {
      const certs = certsSnap.docs
        .map((d) => {
          const c = d.data();
          return c.title ? `${c.title} (${c.issuer || 'Issuer'})` : '';
        })
        .filter(Boolean);
      if (certs.length) lines.push(`CERTIFICATIONS: ${certs.join(', ')}`);
    }

    return lines.join('\n\n');
  } catch (err) {
    console.warn('[AI Generate] Portfolio context load failed:', err);
    return '';
  }
}

function normalizeTask(raw?: string): AIAssistTask {
  if (!raw) return 'custom';
  if (raw === 'description') return 'project_summary';
  if (raw === 'details') return 'project_details_html';
  return raw as AIAssistTask;
}

function getTaskDirective(task: AIAssistTask): { instruction: string; jsonMode?: boolean; maxTokens?: number; isHtml?: boolean } {
  switch (task) {
    case 'project_summary':
      return {
        instruction:
          'Write a crisp, high-impact portfolio project summary (2–3 sentences, 40–75 words) in plain text. No markdown, no quotes, no preamble.',
        maxTokens: 220,
      };
    case 'project_details_html':
      return {
        instruction:
          'Write a rich HTML project case study body using ONLY safe tags: <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, <mark>. Include clear sections for Overview, Key Features, Technical Architecture, and Outcome. Return ONLY raw HTML (no ```html fences, no preamble).',
        maxTokens: 900,
        isHtml: true,
      };
    case 'project_case_study':
      return {
        instruction:
          'Return a strict JSON object with keys: "problem" (string, 2-3 sentences), "solution" (string, 2-3 sentences), "highlights" (array of 4 concise bullet strings), and "metrics" (array of 2-3 objects with "label" and "value" strings — use realistic qualitative labels if exact numbers are not provided, do not invent fake revenue/user numbers).',
        jsonMode: true,
        maxTokens: 650,
      };
    case 'email_reply':
      return {
        instruction:
          'Draft a ready-to-send email reply in plain text (no Subject line, no markdown fences). Reference specific details from the sender message or conversation history. End with the preferred signature. Do not use placeholders like [Your Name].',
        maxTokens: 450,
      };
    case 'compose_email':
      return {
        instruction:
          'Return a strict JSON object with two keys: "subject" (concise compelling email subject line, plain text) and "htmlBody" (clean HTML email body using only <p>, <br>, <ul>, <li>, <strong>, <em>). End with the preferred signature formatted in HTML. No markdown fences.',
        jsonMode: true,
        maxTokens: 700,
        isHtml: true,
      };
    case 'experience':
      return {
        instruction:
          'Write an authentic, impact-focused work experience description in plain text (2–4 concise sentences or 3 crisp bullets using "- "). Focus on responsibilities, tools, and outcomes without fabricating fake metrics.',
        maxTokens: 350,
      };
    case 'skill':
      return {
        instruction:
          'Write a crisp, grounded 1–2 sentence skill description (25–50 words) tailored to real project work in plain text. No preamble.',
        maxTokens: 160,
      };
    case 'certification':
      return {
        instruction:
          'Write a concise 2-sentence showcase blurb describing what this certification validates and how it supports practical engineering work. Plain text, no preamble.',
        maxTokens: 180,
      };
    case 'content':
      return {
        instruction:
          'Write compelling, authentic portfolio copy matching the requested field (Hero tagline, About manifesto, or CTA). Plain text, no quotes or preamble.',
        maxTokens: 450,
      };
    case 'seo':
      return {
        instruction:
          'Return a strict JSON object with keys: "title" (max 60 chars), "description" (140-158 chars), and "keywords" (array of 8-12 concise SEO keyword strings).',
        jsonMode: true,
        maxTokens: 350,
      };
    case 'polish':
      return {
        instruction:
          'Polish and improve the provided text for clarity, flow, and professionalism while keeping the original meaning and approximate length. Return ONLY the improved text.',
        maxTokens: 700,
      };
    case 'shorten':
      return {
        instruction:
          'Make the provided text significantly shorter and punchier while keeping all key facts. Return ONLY the shortened text.',
        maxTokens: 400,
      };
    case 'expand':
      return {
        instruction:
          'Expand the provided text with helpful detail and clear structure while staying faithful to the given facts. Return ONLY the expanded text.',
        maxTokens: 800,
      };
    case 'fix_grammar':
      return {
        instruction:
          'Fix grammar, spelling, and punctuation in the provided text with minimal style changes. Return ONLY the corrected text.',
        maxTokens: 700,
      };
    case 'custom':
    default:
      return {
        instruction:
          'Fulfill the admin writing request cleanly and accurately. Return ONLY the requested content with no meta-commentary.',
        maxTokens: 700,
      };
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const prompt = String(body.prompt || '').trim();
    const currentText = String(body.currentText || '').trim();
    const context = body.context && typeof body.context === 'object' ? body.context : {};
    const task = normalizeTask(body.task || body.type);
    const tone: AITone = (['professional', 'friendly', 'technical', 'concise', 'persuasive'].includes(body.tone)
      ? body.tone
      : 'professional') as AITone;
    const outputFormat: 'plain' | 'html' | undefined = body.outputFormat;

    if (!prompt && !currentText) {
      return NextResponse.json(
        { success: false, error: 'Prompt or existing text is required.' },
        { status: 400 }
      );
    }

    if (!isGroqConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: 'GROQ_API_KEY is not configured in environment variables.',
          groqConfigured: false,
        },
        { status: 503 }
      );
    }

    const profile = await loadAIProfile();
    const effectiveTone: AITone = body.tone ? tone : profile.defaultTone || 'professional';
    const directive = getTaskDirective(task);
    const needsHtml = outputFormat === 'html' || Boolean(directive.isHtml);

    const portfolioContext = profile.includePortfolioContext
      ? await loadPortfolioContextSummary()
      : '';

    const systemParts = [
      buildAIProfileSystemBlock(profile),
      toneInstruction(effectiveTone),
      `TASK DIRECTIVE:\n${directive.instruction}`,
    ];

    if (outputFormat === 'html' && !directive.isHtml && !directive.jsonMode) {
      systemParts.push(
        'Format the output as clean HTML using only <p>, <br>, <ul>, <li>, <strong>, <em>, <mark>. No markdown fences.'
      );
    }

    if (portfolioContext) {
      systemParts.push(`LIVE PORTFOLIO KNOWLEDGE BASE (use only when relevant):\n${portfolioContext}`);
    }

    const userSections: string[] = [];
    if (context && Object.keys(context).length > 0) {
      userSections.push(`CONTEXT:\n${JSON.stringify(context, null, 2)}`);
    }
    if (currentText) {
      userSections.push(`EXISTING TEXT:\n${currentText}`);
    }
    if (prompt) {
      userSections.push(`INSTRUCTION:\n${prompt}`);
    }

    const result = await callGroqChat({
      messages: [
        { role: 'system', content: systemParts.join('\n\n') },
        { role: 'user', content: userSections.join('\n\n') },
      ],
      temperature: directive.jsonMode ? 0.45 : 0.68,
      maxTokens: directive.maxTokens ?? 700,
      jsonMode: directive.jsonMode,
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || 'Groq generation failed.' },
        { status: 502 }
      );
    }

    // Handle structured JSON tasks
    if (directive.jsonMode) {
      try {
        const cleaned = result.content.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed && typeof parsed.htmlBody === 'string') {
          parsed.htmlBody = sanitizeRichHtml(parsed.htmlBody);
        }
        return NextResponse.json({
          success: true,
          task,
          model: result.model,
          data: parsed,
          content: parsed.htmlBody || parsed.description || JSON.stringify(parsed, null, 2),
        });
      } catch {
        return NextResponse.json({
          success: true,
          task,
          model: result.model,
          content: result.content,
        });
      }
    }

    const finalContent = needsHtml
      ? sanitizeRichHtml(result.content.replace(/^```html\s*/i, '').replace(/```$/, '').trim())
      : result.content.trim();

    return NextResponse.json({
      success: true,
      task,
      model: result.model,
      content: finalContent,
    });
  } catch (error) {
    console.error('[API] AI generation error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'AI generation failed.' },
      { status: 500 }
    );
  }
}
