import { afterEach, describe, expect, it, vi } from 'vitest';
import { geminiJson, geminiModel } from './gemini';

const reply = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } }));
const candidate = (text: string, finishReason = 'STOP') => ({
  candidates: [{ content: { parts: [{ text: 'thinking...', thought: true }, { text }] }, finishReason }],
  usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 30, thoughtsTokenCount: 10 },
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the Gemini model', () => {
  it('sends the key in a header and returns the structured reply with its usage, skipping thinking parts', async () => {
    const f = reply(candidate('{"answer":"Hands high.","cited":["a"],"needs_referral":false,"off_topic":false}'));
    vi.stubGlobal('fetch', f);
    const r = await geminiModel('k').answer({ system: 's', user: 'u' });
    expect(r).toEqual({ answer: 'Hands high.', cited: ['a'], needs_referral: false, off_topic: false, usage: { input_tokens: 120, output_tokens: 40, provider: 'gemini' } });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('k');
    expect(url).not.toContain('k=');
  });

  it('marks a reply cut short, or one that breaks the schema, as unavailable but keeps its usage', async () => {
    vi.stubGlobal('fetch', reply(candidate('{"answer":"x"', 'MAX_TOKENS')));
    expect(await geminiModel('k').answer({ system: 's', user: 'u' })).toMatchObject({ unavailable: true, usage: { input_tokens: 120 } });
    vi.stubGlobal('fetch', reply(candidate('{"answer": 5}')));
    expect(await geminiModel('k').answer({ system: 's', user: 'u' })).toMatchObject({ unavailable: true });
  });

  it('turns a bad key or bad request into an error at once, with one logged try', async () => {
    for (const status of [400, 401, 403]) {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const f = vi.fn(async () => new Response('bad', { status }));
      vi.stubGlobal('fetch', f);
      await expect(geminiJson('k', 's', 'u', {})).rejects.toThrow(`Gemini ${status}`);
      expect(f).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledTimes(1);
      warn.mockRestore();
    }
  });

  it('waits and retries when the free tier is busy', async () => {
    vi.useFakeTimers();
    const f = vi.fn().mockResolvedValueOnce(new Response('quota', { status: 429 })).mockResolvedValueOnce(new Response(JSON.stringify(candidate('{"answer":"a","cited":[],"needs_referral":false,"off_topic":false}')), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const done = geminiJson('k', 's', 'u', {});
    await vi.advanceTimersByTimeAsync(1_999);
    expect(f).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect((await done).finished).toBe(true);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('gives up after two tries and logs each failure status, never the key or the question', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const f = vi.fn(async () => new Response('quota', { status: 429 }));
    vi.stubGlobal('fetch', f);
    const done = expect(geminiJson('secret-key', 's', 'my question', {})).rejects.toThrow('Gemini 429');
    await vi.advanceTimersByTimeAsync(2_000);
    await done;
    expect(f).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(2);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('429');
    expect(logged).not.toContain('secret-key');
    expect(logged).not.toContain('my question');
    warn.mockRestore();
  });

  it('retries a timeout or a server error too', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const first of [() => Promise.reject(Object.assign(new Error('timed out'), { name: 'TimeoutError' })), async () => new Response('oops', { status: 500 })]) {
      const f = vi
        .fn()
        .mockImplementationOnce(first)
        .mockResolvedValueOnce(new Response(JSON.stringify(candidate('{"answer":"a","cited":[],"needs_referral":false,"off_topic":false}')), { status: 200 }));
      vi.stubGlobal('fetch', f);
      const done = geminiJson('k', 's', 'u', {});
      await vi.advanceTimersByTimeAsync(2_000);
      expect((await done).finished).toBe(true);
      expect(f).toHaveBeenCalledTimes(2);
    }
    vi.mocked(console.warn).mockRestore();
  });
});
