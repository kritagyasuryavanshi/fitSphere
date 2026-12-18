import { z } from 'zod';
import type { Model } from './answer';

// Google Gemini through its REST API (no SDK). shortcut: the free tier, which may use prompts to improve Google's products,
// so the prompt is minimal (D1, model.ts); a paid Gemini plan or Claude before public launch.
// Lite: on the free tier 3.8 Flash took 20 to 90 s a reply, Lite about 4 s (measured 2026-12-18).
const MODEL = 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

type Part = { text?: string; thought?: boolean };
type Body = {
  candidates?: { content?: { parts?: Part[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
};

/**
 * One structured call: a system instruction, one user turn, and a JSON schema the reply must follow. Returns the reply
 * text (thinking parts left out), whether the model finished normally, and the tokens used. The key goes in a header,
 * never the URL, so it stays out of logs.
 */
export async function geminiJson(apiKey: string, system: string, user: string, schema: object) {
  // Two tries, 2 s apart, 20 s each: a person is waiting. Prod failed 2026-12 on fast 429/5xx answers, so each failed
  // try logs its status (never the key or the question) for the Vercel logs.
  let last: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 2_000));
    const started = Date.now();
    try {
      const res = await send(apiKey, system, user, schema);
      if (res.status === 429 || res.status >= 500) {
        console.warn('gemini try failed', { model: MODEL, attempt: attempt + 1, status: res.status, ms: Date.now() - started });
        last = new Error(`Gemini ${res.status}`);
        continue;
      }
      if (!res.ok) console.warn('gemini try failed', { model: MODEL, attempt: attempt + 1, status: res.status, ms: Date.now() - started });
      return await read(res);
    } catch (e) {
      if (!(e instanceof Error) || (e.name !== 'TimeoutError' && e.name !== 'AbortError' && e.name !== 'TypeError')) throw e;
      console.warn('gemini try failed', { model: MODEL, attempt: attempt + 1, error: e.name, ms: Date.now() - started });
      last = e;
    }
  }
  throw last instanceof Error ? last : new Error('Gemini unavailable');
}

function send(apiKey: string, system: string, user: string, schema: object) {
  return fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema },
    }),
    signal: AbortSignal.timeout(20_000),
  });
}

async function read(res: Response) {
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const body = (await res.json()) as Body;
  const c = body.candidates?.[0];
  const text = (c?.content?.parts ?? []).filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('');
  const u = body.usageMetadata ?? {};
  return {
    text,
    finished: c?.finishReason === 'STOP',
    usage: { input_tokens: u.promptTokenCount ?? 0, output_tokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0), provider: 'gemini' as const },
  };
}

// off_topic: general mode only (new-user path M5); the sourced prompt leaves it false.
const Reply = z.object({ answer: z.string(), cited: z.array(z.string()), needs_referral: z.boolean(), off_topic: z.boolean() });
const SCHEMA = {
  type: 'object',
  properties: { answer: { type: 'string' }, cited: { type: 'array', items: { type: 'string' } }, needs_referral: { type: 'boolean' }, off_topic: { type: 'boolean' } },
  required: ['answer', 'cited', 'needs_referral', 'off_topic'],
};

/** The answer model on Gemini. A reply cut short, or one that breaks the schema, comes back unavailable with its usage. */
export function geminiModel(apiKey: string): Model {
  return {
    // Google may keep free-tier prompts (D1), so the prompt carries only the question, sport and level.
    minimal: true,
    async answer({ system, user }) {
      const r = await geminiJson(apiKey, system, user, SCHEMA);
      const unavailable = { answer: '', cited: [], unavailable: true, usage: r.usage };
      if (!r.finished) return unavailable;
      try {
        const parsed = Reply.safeParse(JSON.parse(r.text));
        return parsed.success ? { ...parsed.data, usage: r.usage } : unavailable;
      } catch {
        return unavailable;
      }
    },
  };
}
