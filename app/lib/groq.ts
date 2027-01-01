import type { AIProfile, AITone } from './types';
import { resolveRuntimeSecret } from './runtimeSecrets';

export const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
] as const;

export const DEFAULT_AI_PROFILE: AIProfile = {
  personaName: 'Rahul Chakradhar',
  roleTagline: 'AI/ML Engineer & Full Stack Developer',
  emailSignature: 'Best regards,\nRahul Chakradhar',
  availability: 'Open for freelance projects, internships, and collaborations.',
  defaultTone: 'professional',
  avoidWords: 'delve, tapestry, synergy, leverage, cutting-edge, game-changer, realm, elevate',
  customInstructions:
    'Write clearly, authentically, and concisely. Avoid robotic filler phrases or excessive hype. Ground project and reply claims strictly in the provided portfolio facts.',
  includePortfolioContext: true,
  examples: [],
  promptLibrary: [
    {
      id: 'preset_collab',
      label: 'Freelance Reply',
      prompt: 'Thank them warmly, confirm interest, mention availability, and ask for scope, timeline, and budget.',
    },
    {
      id: 'preset_cold',
      label: 'Outreach Pitch',
      prompt: 'Write a short, genuine outreach email introducing my AI/ML and Full Stack background and proposing a quick chat.',
    },
    {
      id: 'preset_case',
      label: 'Technical Case Study',
      prompt: 'Write a crisp engineering case study highlighting architecture, core problem, solution, and measurable impact.',
    },
  ],
};

function getCleanGroqApiKey(): string {
  let key = (process.env.GROQ_API_KEY || '').trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key.replace(/\s+/g, '');
}

export function isGroqConfigured(): boolean {
  const key = getCleanGroqApiKey();
  return Boolean(
    key &&
      key !== 'gsk_placeholder_get_free_key_from_groq_console' &&
      !key.includes('[SENSITIVE]')
  );
}

export interface GroqChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GroqResult {
  ok: boolean;
  content: string;
  model?: string;
  error?: string;
}

export async function callGroqChat(params: {
  messages: GroqChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}): Promise<GroqResult> {
  const apiKey = await resolveRuntimeSecret('GROQ_API_KEY', true);
  if (
    !apiKey ||
    apiKey === 'gsk_placeholder_get_free_key_from_groq_console' ||
    apiKey.includes('[SENSITIVE]')
  ) {
    return {
      ok: false,
      content: '',
      error: 'GROQ_API_KEY is not configured. Set it in Admin → Secrets & Env (Instant) or Vercel.',
    };
  }

  let lastError = 'Unknown Groq API error';

  for (const model of GROQ_MODELS) {
    try {
      const payload: Record<string, unknown> = {
        model,
        messages: params.messages,
        temperature: params.temperature ?? 0.65,
        max_tokens: params.maxTokens ?? 1024,
      };
      if (params.jsonMode) {
        payload.response_format = { type: 'json_object' };
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        const text = result?.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim()) {
          return { ok: true, content: text.trim(), model };
        }
        lastError = `Model ${model} returned an empty response.`;
      } else {
        const errBody = await response.json().catch(() => ({}));
        lastError = errBody?.error?.message || `HTTP ${response.status} from ${model}`;
        console.warn(`[Groq] Model ${model} failed: ${lastError}`);
        // If auth failed (401), don't retry other models
        if (response.status === 401) {
          return { ok: false, content: '', error: `Invalid GROQ_API_KEY: ${lastError}` };
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[Groq] Model ${model} exception: ${lastError}`);
    }
  }

  return { ok: false, content: '', error: lastError };
}

export function toneInstruction(tone: AITone): string {
  switch (tone) {
    case 'friendly':
      return 'Tone: warm, approachable, natural, and human.';
    case 'technical':
      return 'Tone: precise, engineering-focused, concrete, and technically credible.';
    case 'concise':
      return 'Tone: brief, direct, zero fluff, easy to scan.';
    case 'persuasive':
      return 'Tone: confident, value-focused, clear call-to-action without sounding salesy.';
    case 'professional':
    default:
      return 'Tone: polished, confident, clear, and respectful.';
  }
}

export function buildAIProfileSystemBlock(profile: AIProfile): string {
  const parts: string[] = [
    `You are the private Admin AI writing assistant for ${profile.personaName} (${profile.roleTagline}).`,
    `Availability: ${profile.availability}`,
    `Preferred Email Signature:\n${profile.emailSignature}`,
  ];

  if (profile.customInstructions?.trim()) {
    parts.push(`Admin Brand Instructions:\n${profile.customInstructions.trim()}`);
  }

  if (profile.avoidWords?.trim()) {
    parts.push(`Avoid using these cliché words/phrases: ${profile.avoidWords.trim()}.`);
  }

  if (Array.isArray(profile.examples) && profile.examples.length > 0) {
    const formatted = profile.examples
      .slice(0, 5)
      .map((ex, i) => `Example ${i + 1} (${ex.label}):\n${ex.content}`)
      .join('\n\n');
    parts.push(`Writing Style Examples (mirror this voice and phrasing):\n${formatted}`);
  }

  parts.push('Never use emojis unless explicitly asked by the user. Never fabricate metrics, credentials, or URLs not provided.');
  return parts.join('\n\n');
}
