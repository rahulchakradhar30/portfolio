import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/app/lib/firebaseAdmin';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { DEFAULT_AI_PROFILE } from '@/app/lib/groq';
import { normalizeMermaidTourConfig } from '@/app/lib/mermaidTourDefaults';
import { resolveRuntimeSecret } from '@/app/lib/runtimeSecrets';
import type { AIProfile } from '@/app/lib/types';

const DOC_COLLECTION = 'site_settings';
const DOC_ID = 'ai_profile';

export async function GET(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const db = getAdminDb();
    const doc = await db.collection(DOC_COLLECTION).doc(DOC_ID).get();
    const stored = doc.exists ? (doc.data() as Partial<AIProfile>) : {};

    const profile: AIProfile = {
      ...DEFAULT_AI_PROFILE,
      ...stored,
      examples: Array.isArray(stored.examples) ? stored.examples : DEFAULT_AI_PROFILE.examples,
      promptLibrary: Array.isArray(stored.promptLibrary)
        ? stored.promptLibrary
        : DEFAULT_AI_PROFILE.promptLibrary,
      mermaidTour: normalizeMermaidTourConfig(stored.mermaidTour),
    };

    const groqKey = await resolveRuntimeSecret('GROQ_API_KEY', true);
    const groqConfigured = Boolean(
      groqKey &&
        groqKey !== 'gsk_placeholder_get_free_key_from_groq_console' &&
        !groqKey.includes('[SENSITIVE]')
    );

    return NextResponse.json({
      success: true,
      profile,
      groqConfigured,
    });
  } catch (error) {
    console.error('[AI Profile GET]', error);
    return NextResponse.json({ success: false, error: 'Failed to load AI profile' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const validTones = new Set(['professional', 'friendly', 'technical', 'concise', 'persuasive']);

    const profile: AIProfile = {
      personaName: String(body.personaName ?? DEFAULT_AI_PROFILE.personaName).trim().slice(0, 120),
      roleTagline: String(body.roleTagline ?? DEFAULT_AI_PROFILE.roleTagline).trim().slice(0, 200),
      emailSignature: String(body.emailSignature ?? DEFAULT_AI_PROFILE.emailSignature).trim().slice(0, 400),
      availability: String(body.availability ?? DEFAULT_AI_PROFILE.availability).trim().slice(0, 300),
      defaultTone: validTones.has(body.defaultTone) ? body.defaultTone : 'professional',
      avoidWords: String(body.avoidWords ?? '').trim().slice(0, 500),
      customInstructions: String(body.customInstructions ?? '').trim().slice(0, 2000),
      includePortfolioContext: body.includePortfolioContext !== false,
      examples: Array.isArray(body.examples)
        ? body.examples
            .filter((e: { label?: string; content?: string }) => e && e.content?.trim())
            .slice(0, 8)
            .map((e: { id?: string; label?: string; content?: string }, idx: number) => ({
              id: String(e.id || `ex_${Date.now()}_${idx}`),
              label: String(e.label || `Example ${idx + 1}`).trim().slice(0, 80),
              content: String(e.content || '').trim().slice(0, 1500),
            }))
        : [],
      promptLibrary: Array.isArray(body.promptLibrary)
        ? body.promptLibrary
            .filter((p: { label?: string; prompt?: string }) => p && p.prompt?.trim())
            .slice(0, 12)
            .map((p: { id?: string; label?: string; prompt?: string }, idx: number) => ({
              id: String(p.id || `pr_${Date.now()}_${idx}`),
              label: String(p.label || `Prompt ${idx + 1}`).trim().slice(0, 60),
              prompt: String(p.prompt || '').trim().slice(0, 800),
            }))
        : [],
      mermaidTour: normalizeMermaidTourConfig(body.mermaidTour),
      updatedAt: new Date().toISOString(),
    };

    const db = getAdminDb();
    await db.collection(DOC_COLLECTION).doc(DOC_ID).set(profile, { merge: true });

    const groqKey = await resolveRuntimeSecret('GROQ_API_KEY', true);
    const groqConfigured = Boolean(
      groqKey &&
        groqKey !== 'gsk_placeholder_get_free_key_from_groq_console' &&
        !groqKey.includes('[SENSITIVE]')
    );

    return NextResponse.json({
      success: true,
      profile,
      groqConfigured,
    });
  } catch (error) {
    console.error('[AI Profile PUT]', error);
    return NextResponse.json({ success: false, error: 'Failed to save AI profile' }, { status: 500 });
  }
}
